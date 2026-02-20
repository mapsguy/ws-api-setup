#!/usr/bin/env node

// src/commands/init.ts
import { confirm as confirm2, input, select } from "@inquirer/prompts";
import chalk2 from "chalk";

// src/lib/ui.ts
import chalk from "chalk";
import ora from "ora";
function banner() {
  console.log();
  console.log(chalk.bold.blue("  \u250C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2510"));
  console.log(chalk.bold.blue("  \u2502") + chalk.bold("   \u{1F527} ws-api-setup \u2014 Workspace API Setup     ") + chalk.bold.blue("\u2502"));
  console.log(chalk.bold.blue("  \u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518"));
  console.log();
}
function step(n, total, msg) {
  console.log(chalk.dim(`
[${n}/${total}]`) + " " + chalk.bold(msg));
}
function success(msg) {
  console.log(chalk.green("  \u2714 ") + msg);
}
function warn(msg) {
  console.log(chalk.yellow("  \u26A0 ") + msg);
}
function error(msg) {
  console.log(chalk.red("  \u2716 ") + msg);
}
function info(msg) {
  console.log(chalk.blue("  \u2139 ") + msg);
}
function dim(msg) {
  console.log(chalk.dim("    " + msg));
}
function spinner(text) {
  return ora({ text, indent: 2 }).start();
}
function summary(lines) {
  console.log();
  console.log(chalk.bold.green("  \u250C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2510"));
  console.log(chalk.bold.green("  \u2502") + chalk.bold("          \u2705 Setup Complete!           ") + chalk.bold.green("\u2502"));
  console.log(chalk.bold.green("  \u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518"));
  console.log();
  for (const line of lines) {
    console.log("  " + line);
  }
  console.log();
}

// src/lib/gcloud.ts
import { execa } from "execa";
import { confirm } from "@inquirer/prompts";
import open from "open";
import { platform } from "os";
var _verbose = false;
function setVerbose(v) {
  _verbose = v;
}
function vlog(...args) {
  if (_verbose) console.log("\x1B[90m[verbose]", ...args, "\x1B[0m");
}
async function gcloud(args, opts) {
  vlog(`gcloud ${[...args, "--format=json"].join(" ")}`);
  const result = await execa("gcloud", [...args, "--format=json"], {
    reject: false,
    env: { ...process.env, CLOUDSDK_CORE_DISABLE_PROMPTS: "1" }
  });
  vlog(`  exit=${result.exitCode} stdout=${result.stdout.slice(0, 200)}`);
  if (result.stderr) vlog(`  stderr=${result.stderr.slice(0, 200)}`);
  if (result.exitCode !== 0) {
    const msg = result.stderr || result.stdout || `gcloud ${args[0]} failed`;
    throw new Error(msg);
  }
  return result.stdout;
}
async function gcloudRaw(args) {
  vlog(`gcloud ${args.join(" ")}`);
  const result = await execa("gcloud", args, {
    reject: false,
    env: { ...process.env, CLOUDSDK_CORE_DISABLE_PROMPTS: "1" }
  });
  vlog(`  exit=${result.exitCode} stdout=${result.stdout.slice(0, 200)}`);
  if (result.stderr) vlog(`  stderr=${result.stderr.slice(0, 200)}`);
  if (result.exitCode !== 0) {
    throw new Error(result.stderr || result.stdout || `gcloud ${args[0]} failed`);
  }
  return result.stdout;
}
async function isGcloudInstalled() {
  try {
    await execa("gcloud", ["version"]);
    return true;
  } catch {
    return false;
  }
}
async function installGcloud(nonInteractive) {
  if (nonInteractive) {
    throw new Error("gcloud CLI not found. Install Google Cloud SDK: https://cloud.google.com/sdk/docs/install");
  }
  const shouldInstall = await confirm({
    message: "gcloud CLI not found. Open the Google Cloud SDK install page?",
    default: true
  });
  if (!shouldInstall) {
    throw new Error("gcloud CLI is required. Install it from https://cloud.google.com/sdk/docs/install");
  }
  const os = platform();
  const urls = {
    darwin: "https://cloud.google.com/sdk/docs/install#mac",
    linux: "https://cloud.google.com/sdk/docs/install#linux",
    win32: "https://cloud.google.com/sdk/docs/install#windows"
  };
  const url = urls[os] || "https://cloud.google.com/sdk/docs/install";
  await open(url);
  info(`Opened ${url} in your browser.`);
  info("Install gcloud, then re-run: ws-api-setup init");
  process.exit(0);
}
async function isAuthenticated() {
  try {
    const out = await gcloud(["auth", "list", "--filter=status:ACTIVE"]);
    const accounts = JSON.parse(out);
    if (accounts.length > 0) {
      return { authenticated: true, account: accounts[0].account };
    }
    return { authenticated: false };
  } catch {
    return { authenticated: false };
  }
}
async function login() {
  info("Opening browser for Google authentication...");
  const result = await execa("gcloud", ["auth", "login", "--brief"], {
    stdio: "inherit"
  });
  if (result.exitCode !== 0) {
    throw new Error("Authentication failed");
  }
  const auth = await isAuthenticated();
  if (!auth.authenticated) throw new Error("Authentication failed \u2014 no active account");
  return auth.account;
}
async function listProjects() {
  const out = await gcloud(["projects", "list"]);
  return JSON.parse(out);
}
async function createProject(projectId) {
  await gcloudRaw(["projects", "create", projectId, "--set-as-default"]);
}
async function setProject(projectId) {
  await gcloudRaw(["config", "set", "project", projectId]);
}
async function getCurrentProject() {
  try {
    const out = await gcloudRaw(["config", "get-value", "project"]);
    const val = out.trim();
    return val && val !== "(unset)" ? val : null;
  } catch {
    return null;
  }
}
async function isBillingEnabled(projectId) {
  try {
    const out = await gcloud(["billing", "projects", "describe", projectId]);
    const info2 = JSON.parse(out);
    return info2.billingEnabled === true;
  } catch {
    return false;
  }
}
async function getActiveAccount() {
  try {
    const out = await gcloudRaw(["config", "get-value", "account"]);
    const val = out.trim();
    return val && val !== "(unset)" ? val : null;
  } catch {
    return null;
  }
}

// src/constants.ts
var WORKSPACE_APIS = [
  { id: "gmail.googleapis.com", name: "Gmail API" },
  { id: "drive.googleapis.com", name: "Google Drive API" },
  { id: "calendar-json.googleapis.com", name: "Google Calendar API" },
  { id: "docs.googleapis.com", name: "Google Docs API" },
  { id: "sheets.googleapis.com", name: "Google Sheets API" },
  { id: "slides.googleapis.com", name: "Google Slides API" },
  { id: "people.googleapis.com", name: "Google People API (Contacts)" },
  { id: "tasks.googleapis.com", name: "Google Tasks API" },
  { id: "admin.googleapis.com", name: "Admin SDK API" },
  { id: "chat.googleapis.com", name: "Google Chat API" },
  { id: "forms.googleapis.com", name: "Google Forms API" },
  { id: "keep.googleapis.com", name: "Google Keep API" },
  { id: "script.googleapis.com", name: "Apps Script API" },
  { id: "classroom.googleapis.com", name: "Classroom API" }
];
var DEFAULT_SCOPES = [
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/presentations",
  "https://www.googleapis.com/auth/contacts",
  "https://www.googleapis.com/auth/tasks",
  "https://www.googleapis.com/auth/admin.directory.user.readonly",
  "https://www.googleapis.com/auth/chat.messages",
  "https://www.googleapis.com/auth/forms",
  "https://www.googleapis.com/auth/keep",
  "https://www.googleapis.com/auth/script.projects",
  "https://www.googleapis.com/auth/classroom.courses.readonly"
];
var OAUTH_REDIRECT_PORT = 8085;
var OAUTH_REDIRECT_URI = `http://localhost:${OAUTH_REDIRECT_PORT}`;

// src/lib/apis.ts
async function getEnabledApis(projectId) {
  try {
    const out = await gcloud(["services", "list", "--enabled", "--project", projectId]);
    const services = JSON.parse(out);
    return new Set(services.map((s) => s.config.name));
  } catch {
    return /* @__PURE__ */ new Set();
  }
}
async function enableAllApis(projectId) {
  const alreadyEnabled = await getEnabledApis(projectId);
  const enabled = [];
  const skipped = [];
  const failed = [];
  for (const api of WORKSPACE_APIS) {
    if (alreadyEnabled.has(api.id)) {
      skipped.push(api.name);
      dim(`${api.name} \u2014 already enabled`);
      continue;
    }
    const s = spinner(`Enabling ${api.name}...`);
    try {
      await gcloudRaw(["services", "enable", api.id, "--project", projectId]);
      s.succeed(`${api.name} enabled`);
      enabled.push(api.name);
    } catch (err) {
      s.fail(`${api.name} \u2014 failed`);
      const msg = err instanceof Error ? err.message : String(err);
      dim(msg.slice(0, 200));
      failed.push(api.name);
    }
  }
  return { enabled, skipped, failed };
}

// src/lib/oauth.ts
import { writeFile, readFile, access } from "fs/promises";
import { createServer } from "http";
import open2 from "open";
import { join } from "path";
var _verbose2 = false;
function setVerbose2(v) {
  _verbose2 = v;
}
function vlog2(...args) {
  if (_verbose2) console.log("\x1B[90m[verbose]", ...args, "\x1B[0m");
}
async function configureConsentScreen(projectId, appName) {
  const email = await getActiveAccount();
  if (!email) throw new Error("No active gcloud account found");
  const s = spinner("Configuring OAuth consent screen...");
  try {
    const tokenOut = await gcloudRaw(["auth", "print-access-token"]);
    const accessToken = tokenOut.trim();
    vlog2(`GET https://oauth2.googleapis.com/v1/projects/${projectId}/brands`);
    const checkRes = await fetch(
      `https://oauth2.googleapis.com/v1/projects/${projectId}/brands`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );
    vlog2(`  status=${checkRes.status}`);
    if (checkRes.ok) {
      const data = await checkRes.json();
      vlog2(`  brands found: ${data.brands?.length ?? 0}`);
      if (data.brands && data.brands.length > 0) {
        s.succeed("OAuth consent screen already configured");
        return;
      }
    }
    vlog2(`POST https://oauth2.googleapis.com/v1/projects/${projectId}/brands`);
    const createRes = await fetch(
      `https://oauth2.googleapis.com/v1/projects/${projectId}/brands`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          applicationTitle: appName,
          supportEmail: email
        })
      }
    );
    vlog2(`  status=${createRes.status}`);
    if (createRes.ok) {
      s.succeed("OAuth consent screen configured");
      return;
    }
    const errBody = await createRes.text();
    vlog2(`  error body: ${errBody.slice(0, 300)}`);
    if (errBody.includes("already exists") || errBody.includes("ALREADY_EXISTS")) {
      s.succeed("OAuth consent screen already configured");
      return;
    }
    throw new Error(`API returned ${createRes.status}: ${errBody.slice(0, 200)}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    s.fail("Could not auto-configure consent screen");
    dim(msg.slice(0, 300));
    warn("Configure it manually at:");
    dim(`https://console.cloud.google.com/apis/credentials/consent?project=${projectId}`);
    dim(`Set app name to "${appName}", support email to "${email}", user type to "External".`);
  }
}
async function createOAuthCredentials(projectId, outputDir) {
  const credPath = join(outputDir, "credentials.json");
  try {
    await access(credPath);
    dim("credentials.json already exists, skipping creation");
    return credPath;
  } catch {
  }
  const s = spinner("Creating OAuth 2.0 client credentials...");
  try {
    const tokenOut = await gcloudRaw(["auth", "print-access-token"]);
    const accessToken = tokenOut.trim();
    const body = JSON.stringify({
      client_id: "",
      client_secret: "",
      redirect_uris: [OAUTH_REDIRECT_URI, "urn:ietf:wg:oauth:2.0:oob"],
      client_type: "INSTALLED_APP",
      name: "ws-api-setup Desktop Client"
    });
    const response = await fetch(
      `https://oauth2.googleapis.com/v1/projects/${projectId}/oauthClients?alt=json`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body
      }
    );
    if (!response.ok) {
      const result = await gcloud([
        "alpha",
        "iap",
        "oauth-clients",
        "create",
        `projects/${projectId}/brands/-`,
        `--display_name=ws-api-setup Desktop Client`
      ]);
      const client = JSON.parse(result);
      const credentials2 = {
        installed: {
          client_id: client.name?.split("/").pop() || client.clientId || "",
          client_secret: client.secret || "",
          auth_uri: "https://accounts.google.com/o/oauth2/auth",
          token_uri: "https://oauth2.googleapis.com/token",
          redirect_uris: [OAUTH_REDIRECT_URI, "urn:ietf:wg:oauth:2.0:oob"]
        }
      };
      await writeFile(credPath, JSON.stringify(credentials2, null, 2));
      s.succeed("OAuth credentials created");
      return credPath;
    }
    const data = await response.json();
    const credentials = {
      installed: {
        client_id: data.clientId || data.client_id || "",
        client_secret: data.clientSecret || data.client_secret || "",
        auth_uri: "https://accounts.google.com/o/oauth2/auth",
        token_uri: "https://oauth2.googleapis.com/token",
        redirect_uris: [OAUTH_REDIRECT_URI, "urn:ietf:wg:oauth:2.0:oob"]
      }
    };
    await writeFile(credPath, JSON.stringify(credentials, null, 2));
    s.succeed("OAuth credentials created");
    return credPath;
  } catch (err) {
    s.fail("Failed to create OAuth credentials automatically");
    const msg = err instanceof Error ? err.message : String(err);
    dim(msg.slice(0, 300));
    warn("Create credentials manually at:");
    dim(`https://console.cloud.google.com/apis/credentials?project=${projectId}`);
    dim('Choose "OAuth client ID" \u2192 "Desktop app" \u2192 Download JSON \u2192 Save as credentials.json');
    return credPath;
  }
}
async function runOAuthFlow(credentialsPath, outputDir) {
  const tokenPath = join(outputDir, "token.json");
  try {
    await access(tokenPath);
    dim("token.json already exists, skipping OAuth flow");
    return tokenPath;
  } catch {
  }
  let credentials;
  try {
    const raw = await readFile(credentialsPath, "utf-8");
    credentials = JSON.parse(raw);
  } catch {
    warn("Could not read credentials.json \u2014 skipping OAuth flow");
    return null;
  }
  const { client_id, client_secret } = credentials.installed;
  if (!client_id || !client_secret) {
    warn("credentials.json is incomplete \u2014 skipping OAuth flow");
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
  info("Opening browser for OAuth consent...");
  return new Promise((resolve2) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url, `http://localhost:${OAUTH_REDIRECT_PORT}`);
      const code = url.searchParams.get("code");
      const error2 = url.searchParams.get("error");
      if (error2) {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end("<h1>Authorization denied</h1><p>You can close this window.</p>");
        server.close();
        warn("OAuth authorization denied");
        resolve2(null);
        return;
      }
      if (!code) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end("<h1>Missing code</h1>");
        return;
      }
      try {
        const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id,
            client_secret,
            redirect_uri: OAUTH_REDIRECT_URI,
            grant_type: "authorization_code"
          })
        });
        const tokens = await tokenResponse.json();
        await writeFile(tokenPath, JSON.stringify(tokens, null, 2));
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end("<h1>\u2705 Authorization successful!</h1><p>You can close this window and return to the terminal.</p>");
        server.close();
        success("OAuth tokens saved to token.json");
        resolve2(tokenPath);
      } catch (err) {
        res.writeHead(500, { "Content-Type": "text/html" });
        res.end("<h1>Token exchange failed</h1>");
        server.close();
        error("Token exchange failed");
        resolve2(null);
      }
    });
    server.listen(OAUTH_REDIRECT_PORT, () => {
      open2(authUrl.toString()).catch(() => {
        warn("Could not open browser. Visit this URL manually:");
        dim(authUrl.toString());
      });
    });
    setTimeout(() => {
      server.close();
      warn("OAuth flow timed out (2 min)");
      resolve2(null);
    }, 12e4);
  });
}

// src/commands/init.ts
import { resolve } from "path";
var TOTAL_STEPS = 8;
async function initCommand(opts) {
  const outputDir = resolve(opts.outputDir || ".");
  const summaryLines = [];
  if (opts.verbose) {
    setVerbose(true);
    setVerbose2(true);
    console.log("\x1B[90m[verbose] Verbose mode enabled\x1B[0m");
  }
  banner();
  step(1, TOTAL_STEPS, "Checking for gcloud CLI");
  const installed = await isGcloudInstalled();
  if (!installed) {
    await installGcloud(opts.nonInteractive);
    return;
  }
  success("gcloud CLI found");
  step(2, TOTAL_STEPS, "Checking authentication");
  let auth = await isAuthenticated();
  if (!auth.authenticated) {
    if (opts.nonInteractive) {
      throw new Error("Not authenticated. Run: gcloud auth login");
    }
    warn("Not logged in to gcloud");
    const account = await login();
    auth = { authenticated: true, account };
  }
  success(`Authenticated as ${chalk2.cyan(auth.account)}`);
  summaryLines.push(`Account: ${auth.account}`);
  step(3, TOTAL_STEPS, "Setting up GCP project");
  let projectId = opts.project || null;
  if (!projectId) {
    const current = await getCurrentProject();
    if (current && !opts.nonInteractive) {
      const useCurrent = await confirm2({
        message: `Use current project "${chalk2.cyan(current)}"?`,
        default: true
      });
      if (useCurrent) projectId = current;
    } else if (current && opts.nonInteractive) {
      projectId = current;
    }
  }
  if (!projectId && !opts.nonInteractive) {
    const choice = await select({
      message: "How would you like to set up a project?",
      choices: [
        { name: "Create a new project", value: "create" },
        { name: "Select an existing project", value: "select" }
      ]
    });
    if (choice === "create") {
      projectId = await input({
        message: "Enter project ID (lowercase, hyphens ok):",
        validate: (v) => /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(v) || "Must be 6-30 chars, lowercase letters, digits, hyphens"
      });
      const s = spinner(`Creating project ${projectId}...`);
      try {
        await createProject(projectId);
        s.succeed(`Project ${chalk2.cyan(projectId)} created`);
      } catch (err) {
        s.fail("Failed to create project");
        throw err;
      }
    } else {
      const s = spinner("Fetching projects...");
      const projects = await listProjects();
      s.stop();
      if (projects.length === 0) {
        throw new Error("No projects found. Create one at https://console.cloud.google.com");
      }
      projectId = await select({
        message: "Select a project:",
        choices: projects.map((p) => ({
          name: `${p.projectId} (${p.name})`,
          value: p.projectId
        }))
      });
    }
  }
  if (!projectId) {
    throw new Error("No project selected. Use --project flag or run interactively.");
  }
  await setProject(projectId);
  success(`Project set to ${chalk2.cyan(projectId)}`);
  summaryLines.push(`Project: ${projectId}`);
  step(4, TOTAL_STEPS, "Checking billing status");
  const s4 = spinner("Checking billing...");
  const billing = await isBillingEnabled(projectId);
  if (billing) {
    s4.succeed("Billing is enabled");
  } else {
    s4.warn("Billing is not enabled");
    warn("Some APIs (Chat, Keep, Classroom) may require billing.");
    dim(`Enable at: https://console.cloud.google.com/billing/linkedaccount?project=${projectId}`);
    summaryLines.push("\u26A0 Billing: not enabled (some APIs may not work)");
  }
  step(5, TOTAL_STEPS, "Enabling Workspace APIs");
  const { enabled, skipped, failed } = await enableAllApis(projectId);
  if (enabled.length > 0) summaryLines.push(`APIs enabled: ${enabled.length}`);
  if (skipped.length > 0) summaryLines.push(`APIs already enabled: ${skipped.length}`);
  if (failed.length > 0) summaryLines.push(`APIs failed: ${failed.join(", ")}`);
  step(6, TOTAL_STEPS, "Configuring OAuth consent screen");
  let appName = "My Workspace App";
  if (!opts.nonInteractive) {
    appName = await input({
      message: "App name for OAuth consent screen:",
      default: appName
    });
  }
  try {
    await configureConsentScreen(projectId, appName);
  } catch {
    warn("Consent screen may need manual configuration");
  }
  step(7, TOTAL_STEPS, "Creating OAuth credentials");
  const credPath = await createOAuthCredentials(projectId, outputDir);
  summaryLines.push(`Credentials: ${credPath}`);
  step(8, TOTAL_STEPS, "Initial OAuth token flow (optional)");
  let shouldRunOAuth = false;
  if (!opts.nonInteractive) {
    shouldRunOAuth = await confirm2({
      message: "Run OAuth flow now to get a refresh token?",
      default: false
    });
  }
  if (shouldRunOAuth) {
    const tokenPath = await runOAuthFlow(credPath, outputDir);
    if (tokenPath) {
      summaryLines.push(`Token: ${tokenPath}`);
    }
  } else {
    dim("Skipped. You can run the OAuth flow later with your app.");
  }
  summaryLines.push("");
  summaryLines.push(chalk2.bold("Next steps:"));
  summaryLines.push(`  1. Use credentials.json in your app`);
  summaryLines.push(`  2. See Google's client library quickstarts`);
  summaryLines.push(`  3. ${chalk2.dim("https://developers.google.com/workspace/guides/get-started")}`);
  summary(summaryLines);
}

// src/index.ts
function parseArgs(argv) {
  const args = argv.slice(2);
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--non-interactive" || arg === "--ci") {
      flags.nonInteractive = true;
    } else if (arg === "--project" && args[i + 1]) {
      flags.project = args[++i];
    } else if (arg.startsWith("--project=")) {
      flags.project = arg.split("=")[1];
    } else if (arg === "--output-dir" && args[i + 1]) {
      flags.outputDir = args[++i];
    } else if (arg.startsWith("--output-dir=")) {
      flags.outputDir = arg.split("=")[1];
    } else if (arg === "--verbose") {
      flags.verbose = true;
    } else if (arg === "--help" || arg === "-h") {
      flags.help = true;
    } else if (arg === "--version" || arg === "-v") {
      flags.version = true;
    } else if (!arg.startsWith("-")) {
      positional.push(arg);
    }
  }
  return { flags, command: positional[0] };
}
function printHelp() {
  console.log(`
  ${"\x1B[1m"}ws-api-setup${"\x1B[0m"} \u2014 Automate Google Workspace API setup

  ${"\x1B[1m"}Usage:${"\x1B[0m"}
    ws-api-setup init [options]

  ${"\x1B[1m"}Options:${"\x1B[0m"}
    --project <id>       Use a specific GCP project
    --output-dir <dir>   Where to save credentials (default: .)
    --non-interactive     Skip prompts (for CI)
    --verbose            Log every gcloud command and API call
    --help, -h           Show this help
    --version, -v        Show version

  ${"\x1B[1m"}Examples:${"\x1B[0m"}
    npx ws-api-setup init
    ws-api-setup init --project my-project-123
    ws-api-setup init --non-interactive --project my-project-123
`);
}
async function main() {
  const { flags, command } = parseArgs(process.argv);
  if (flags.version) {
    console.log("1.0.0");
    return;
  }
  if (flags.help || !command) {
    printHelp();
    return;
  }
  if (command === "init") {
    try {
      await initCommand({
        nonInteractive: !!flags.nonInteractive,
        verbose: !!flags.verbose,
        project: flags.project,
        outputDir: flags.outputDir
      });
    } catch (err) {
      error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  } else {
    error(`Unknown command: ${command}`);
    printHelp();
    process.exit(1);
  }
}
main();
