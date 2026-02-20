import { gcloud, gcloudRaw, getActiveAccount, setVerbose as _sv } from "./gcloud.js";

let _verbose = false;
export function setVerbose(v: boolean) { _verbose = v; }
function vlog(...args: unknown[]) {
  if (_verbose) console.log("\x1b[90m[verbose]", ...args, "\x1b[0m");
}
import { DEFAULT_SCOPES, OAUTH_REDIRECT_PORT, OAUTH_REDIRECT_URI } from "../constants.js";
import * as ui from "./ui.js";
import { writeFile, readFile, access } from "fs/promises";
import { createServer } from "http";
import open from "open";
import { join } from "path";

interface OAuthCredentials {
  installed: {
    client_id: string;
    client_secret: string;
    auth_uri: string;
    token_uri: string;
    redirect_uris: string[];
  };
}

/**
 * Configure OAuth consent screen via the OAuth2 REST API directly.
 * Falls back to manual instructions if it can't be done automatically.
 */
export async function configureConsentScreen(projectId: string, appName: string): Promise<void> {
  const email = await getActiveAccount();
  if (!email) throw new Error("No active gcloud account found");

  const s = ui.spinner("Configuring OAuth consent screen...");

  try {
    const tokenOut = await gcloudRaw(["auth", "print-access-token"]);
    const accessToken = tokenOut.trim();

    // Check if consent screen already exists
    vlog(`GET https://oauth2.googleapis.com/v1/projects/${projectId}/brands`);
    const checkRes = await fetch(
      `https://oauth2.googleapis.com/v1/projects/${projectId}/brands`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    vlog(`  status=${checkRes.status}`);
    if (checkRes.ok) {
      const data = await checkRes.json() as { brands?: unknown[] };
      vlog(`  brands found: ${data.brands?.length ?? 0}`);
      if (data.brands && data.brands.length > 0) {
        s.succeed("OAuth consent screen already configured");
        return;
      }
    }

    // Create the OAuth brand (consent screen)
    vlog(`POST https://oauth2.googleapis.com/v1/projects/${projectId}/brands`);
    const createRes = await fetch(
      `https://oauth2.googleapis.com/v1/projects/${projectId}/brands`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          applicationTitle: appName,
          supportEmail: email,
        }),
      }
    );

    vlog(`  status=${createRes.status}`);
    if (createRes.ok) {
      s.succeed("OAuth consent screen configured");
      return;
    }

    const errBody = await createRes.text();
    vlog(`  error body: ${errBody.slice(0, 300)}`);
    if (errBody.includes("already exists") || errBody.includes("ALREADY_EXISTS")) {
      s.succeed("OAuth consent screen already configured");
      return;
    }

    throw new Error(`API returned ${createRes.status}: ${errBody.slice(0, 200)}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    s.fail("Could not auto-configure consent screen");
    ui.dim(msg.slice(0, 300));
    ui.warn("Configure it manually at:");
    ui.dim(`https://console.cloud.google.com/apis/credentials/consent?project=${projectId}`);
    ui.dim(`Set app name to "${appName}", support email to "${email}", user type to "External".`);
  }
}

/**
 * Create OAuth 2.0 Desktop credentials and save to credentials.json
 */
export async function createOAuthCredentials(projectId: string, outputDir: string): Promise<string> {
  const credPath = join(outputDir, "credentials.json");

  // Check if credentials.json already exists
  try {
    await access(credPath);
    ui.dim("credentials.json already exists, skipping creation");
    return credPath;
  } catch {
    // doesn't exist, create it
  }

  // Create OAuth client via gcloud
  const s = ui.spinner("Creating OAuth 2.0 client credentials...");
  try {
    // Use REST API via gcloud's access token
    const tokenOut = await gcloudRaw(["auth", "print-access-token"]);
    const accessToken = tokenOut.trim();

    const body = JSON.stringify({
      client_id: "",
      client_secret: "",
      redirect_uris: [OAUTH_REDIRECT_URI, "urn:ietf:wg:oauth:2.0:oob"],
      client_type: "INSTALLED_APP",
      name: "ws-api-setup Desktop Client",
    });

    // Create the OAuth client
    const response = await fetch(
      `https://oauth2.googleapis.com/v1/projects/${projectId}/oauthClients?alt=json`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body,
      }
    );

    // Fallback: use gcloud alpha to create credentials
    if (!response.ok) {
      // Try gcloud approach
      const result = await gcloud([
        "alpha", "iap", "oauth-clients", "create",
        `projects/${projectId}/brands/-`,
        `--display_name=ws-api-setup Desktop Client`,
      ]);
      const client = JSON.parse(result);

      const credentials: OAuthCredentials = {
        installed: {
          client_id: client.name?.split("/").pop() || client.clientId || "",
          client_secret: client.secret || "",
          auth_uri: "https://accounts.google.com/o/oauth2/auth",
          token_uri: "https://oauth2.googleapis.com/token",
          redirect_uris: [OAUTH_REDIRECT_URI, "urn:ietf:wg:oauth:2.0:oob"],
        },
      };

      await writeFile(credPath, JSON.stringify(credentials, null, 2));
      s.succeed("OAuth credentials created");
      return credPath;
    }

    const data = await response.json();
    const credentials: OAuthCredentials = {
      installed: {
        client_id: data.clientId || data.client_id || "",
        client_secret: data.clientSecret || data.client_secret || "",
        auth_uri: "https://accounts.google.com/o/oauth2/auth",
        token_uri: "https://oauth2.googleapis.com/token",
        redirect_uris: [OAUTH_REDIRECT_URI, "urn:ietf:wg:oauth:2.0:oob"],
      },
    };

    await writeFile(credPath, JSON.stringify(credentials, null, 2));
    s.succeed("OAuth credentials created");
    return credPath;
  } catch (err) {
    s.fail("Failed to create OAuth credentials automatically");
    const msg = err instanceof Error ? err.message : String(err);
    ui.dim(msg.slice(0, 300));
    ui.warn("Create credentials manually at:");
    ui.dim(`https://console.cloud.google.com/apis/credentials?project=${projectId}`);
    ui.dim('Choose "OAuth client ID" → "Desktop app" → Download JSON → Save as credentials.json');
    return credPath;
  }
}

/**
 * Run the OAuth flow: open browser, receive code, exchange for tokens, save token.json
 */
export async function runOAuthFlow(credentialsPath: string, outputDir: string): Promise<string | null> {
  const tokenPath = join(outputDir, "token.json");

  // Check existing
  try {
    await access(tokenPath);
    ui.dim("token.json already exists, skipping OAuth flow");
    return tokenPath;
  } catch {
    // proceed
  }

  let credentials: OAuthCredentials;
  try {
    const raw = await readFile(credentialsPath, "utf-8");
    credentials = JSON.parse(raw);
  } catch {
    ui.warn("Could not read credentials.json — skipping OAuth flow");
    return null;
  }

  const { client_id, client_secret } = credentials.installed;
  if (!client_id || !client_secret) {
    ui.warn("credentials.json is incomplete — skipping OAuth flow");
    return null;
  }

  const scopes = DEFAULT_SCOPES.join(" ");
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", client_id);
  authUrl.searchParams.set("redirect_uri", OAUTH_REDIRECT_URI);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", scopes);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");

  ui.info("Opening browser for OAuth consent...");

  return new Promise<string | null>((resolve) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url!, `http://localhost:${OAUTH_REDIRECT_PORT}`);
      const code = url.searchParams.get("code");
      const error = url.searchParams.get("error");

      if (error) {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end("<h1>Authorization denied</h1><p>You can close this window.</p>");
        server.close();
        ui.warn("OAuth authorization denied");
        resolve(null);
        return;
      }

      if (!code) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end("<h1>Missing code</h1>");
        return;
      }

      // Exchange code for tokens
      try {
        const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id,
            client_secret,
            redirect_uri: OAUTH_REDIRECT_URI,
            grant_type: "authorization_code",
          }),
        });

        const tokens = await tokenResponse.json();
        await writeFile(tokenPath, JSON.stringify(tokens, null, 2));

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end("<h1>✅ Authorization successful!</h1><p>You can close this window and return to the terminal.</p>");
        server.close();
        ui.success("OAuth tokens saved to token.json");
        resolve(tokenPath);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/html" });
        res.end("<h1>Token exchange failed</h1>");
        server.close();
        ui.error("Token exchange failed");
        resolve(null);
      }
    });

    server.listen(OAUTH_REDIRECT_PORT, () => {
      open(authUrl.toString()).catch(() => {
        ui.warn("Could not open browser. Visit this URL manually:");
        ui.dim(authUrl.toString());
      });
    });

    // Timeout after 2 minutes
    setTimeout(() => {
      server.close();
      ui.warn("OAuth flow timed out (2 min)");
      resolve(null);
    }, 120_000);
  });
}
