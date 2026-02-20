import { execa, type ExecaError } from "execa";
import { confirm } from "@inquirer/prompts";
import open from "open";
import * as ui from "./ui.js";
import { platform } from "os";

let _verbose = false;
export function setVerbose(v: boolean) { _verbose = v; }

function vlog(...args: unknown[]) {
  if (_verbose) console.log("\x1b[90m[verbose]", ...args, "\x1b[0m");
}

export interface GcloudProject {
  projectId: string;
  name: string;
  projectNumber: string;
}

/** Run a gcloud command and return stdout. Throws on failure. */
export async function gcloud(args: string[], opts?: { quiet?: boolean }): Promise<string> {
  vlog(`gcloud ${[...args, "--format=json"].join(" ")}`);
  const result = await execa("gcloud", [...args, "--format=json"], {
    reject: false,
    env: { ...process.env, CLOUDSDK_CORE_DISABLE_PROMPTS: "1" },
  });
  vlog(`  exit=${result.exitCode} stdout=${result.stdout.slice(0, 200)}`);
  if (result.stderr) vlog(`  stderr=${result.stderr.slice(0, 200)}`);
  if (result.exitCode !== 0) {
    const msg = result.stderr || result.stdout || `gcloud ${args[0]} failed`;
    throw new Error(msg);
  }
  return result.stdout;
}

/** Run gcloud without --format=json */
export async function gcloudRaw(args: string[]): Promise<string> {
  vlog(`gcloud ${args.join(" ")}`);
  const result = await execa("gcloud", args, {
    reject: false,
    env: { ...process.env, CLOUDSDK_CORE_DISABLE_PROMPTS: "1" },
  });
  vlog(`  exit=${result.exitCode} stdout=${result.stdout.slice(0, 200)}`);
  if (result.stderr) vlog(`  stderr=${result.stderr.slice(0, 200)}`);
  if (result.exitCode !== 0) {
    throw new Error(result.stderr || result.stdout || `gcloud ${args[0]} failed`);
  }
  return result.stdout;
}

/** Check if gcloud CLI is installed */
export async function isGcloudInstalled(): Promise<boolean> {
  try {
    await execa("gcloud", ["version"]);
    return true;
  } catch {
    return false;
  }
}

/** Offer to install gcloud SDK */
export async function installGcloud(nonInteractive: boolean): Promise<void> {
  if (nonInteractive) {
    throw new Error("gcloud CLI not found. Install Google Cloud SDK: https://cloud.google.com/sdk/docs/install");
  }

  const shouldInstall = await confirm({
    message: "gcloud CLI not found. Open the Google Cloud SDK install page?",
    default: true,
  });

  if (!shouldInstall) {
    throw new Error("gcloud CLI is required. Install it from https://cloud.google.com/sdk/docs/install");
  }

  const os = platform();
  const urls: Record<string, string> = {
    darwin: "https://cloud.google.com/sdk/docs/install#mac",
    linux: "https://cloud.google.com/sdk/docs/install#linux",
    win32: "https://cloud.google.com/sdk/docs/install#windows",
  };
  const url = urls[os] || "https://cloud.google.com/sdk/docs/install";

  await open(url);
  ui.info(`Opened ${url} in your browser.`);
  ui.info("Install gcloud, then re-run: ws-api-setup init");
  process.exit(0);
}

/** Check if user is authenticated */
export async function isAuthenticated(): Promise<{ authenticated: boolean; account?: string }> {
  try {
    const out = await gcloud(["auth", "list", "--filter=status:ACTIVE"]);
    const accounts = JSON.parse(out) as Array<{ account: string }>;
    if (accounts.length > 0) {
      return { authenticated: true, account: accounts[0].account };
    }
    return { authenticated: false };
  } catch {
    return { authenticated: false };
  }
}

/** Run gcloud auth login interactively */
export async function login(): Promise<string> {
  ui.info("Opening browser for Google authentication...");
  const result = await execa("gcloud", ["auth", "login", "--brief"], {
    stdio: "inherit",
  });
  if (result.exitCode !== 0) {
    throw new Error("Authentication failed");
  }
  const auth = await isAuthenticated();
  if (!auth.authenticated) throw new Error("Authentication failed — no active account");
  return auth.account!;
}

/** List existing projects */
export async function listProjects(): Promise<GcloudProject[]> {
  const out = await gcloud(["projects", "list"]);
  return JSON.parse(out) as GcloudProject[];
}

/** Create a new project */
export async function createProject(projectId: string): Promise<void> {
  await gcloudRaw(["projects", "create", projectId, "--set-as-default"]);
}

/** Set active project */
export async function setProject(projectId: string): Promise<void> {
  await gcloudRaw(["config", "set", "project", projectId]);
}

/** Get the current project */
export async function getCurrentProject(): Promise<string | null> {
  try {
    const out = await gcloudRaw(["config", "get-value", "project"]);
    const val = out.trim();
    return val && val !== "(unset)" ? val : null;
  } catch {
    return null;
  }
}

/** Check if billing is enabled on a project */
export async function isBillingEnabled(projectId: string): Promise<boolean> {
  try {
    const out = await gcloud(["billing", "projects", "describe", projectId]);
    const info = JSON.parse(out);
    return info.billingEnabled === true;
  } catch {
    return false;
  }
}

/** Get the active account email */
export async function getActiveAccount(): Promise<string | null> {
  try {
    const out = await gcloudRaw(["config", "get-value", "account"]);
    const val = out.trim();
    return val && val !== "(unset)" ? val : null;
  } catch {
    return null;
  }
}
