import { confirm, input, select } from "@inquirer/prompts";
import chalk from "chalk";
import * as ui from "../lib/ui.js";
import * as gc from "../lib/gcloud.js";
import { enableAllApis } from "../lib/apis.js";
import { configureConsentScreen, createOAuthCredentials, runOAuthFlow, setVerbose as setOAuthVerbose } from "../lib/oauth.js";
import { setVerbose as setGcloudVerbose } from "../lib/gcloud.js";
import { resolve } from "path";

const TOTAL_STEPS = 8;

export interface InitOptions {
  nonInteractive: boolean;
  verbose: boolean;
  project?: string;
  outputDir?: string;
}

export async function initCommand(opts: InitOptions): Promise<void> {
  const outputDir = resolve(opts.outputDir || ".");
  const summaryLines: string[] = [];

  if (opts.verbose) {
    setGcloudVerbose(true);
    setOAuthVerbose(true);
    console.log("\x1b[90m[verbose] Verbose mode enabled\x1b[0m");
  }

  ui.banner();

  // ── Step 1: Check gcloud CLI ──────────────────────────
  ui.step(1, TOTAL_STEPS, "Checking for gcloud CLI");

  const installed = await gc.isGcloudInstalled();
  if (!installed) {
    await gc.installGcloud(opts.nonInteractive);
    return; // installGcloud exits or throws
  }
  ui.success("gcloud CLI found");

  // ── Step 2: Check auth ────────────────────────────────
  ui.step(2, TOTAL_STEPS, "Checking authentication");

  let auth = await gc.isAuthenticated();
  if (!auth.authenticated) {
    if (opts.nonInteractive) {
      throw new Error("Not authenticated. Run: gcloud auth login");
    }
    ui.warn("Not logged in to gcloud");
    const account = await gc.login();
    auth = { authenticated: true, account };
  }
  ui.success(`Authenticated as ${chalk.cyan(auth.account)}`);
  summaryLines.push(`Account: ${auth.account}`);

  // ── Step 3: Select or create project ──────────────────
  ui.step(3, TOTAL_STEPS, "Setting up GCP project");

  let projectId: string | null = opts.project || null;

  if (!projectId) {
    const current = await gc.getCurrentProject();
    if (current && !opts.nonInteractive) {
      const useCurrent = await confirm({
        message: `Use current project "${chalk.cyan(current)}"?`,
        default: true,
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
        { name: "Select an existing project", value: "select" },
      ],
    });

    if (choice === "create") {
      projectId = await input({
        message: "Enter project ID (lowercase, hyphens ok):",
        validate: (v) => /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(v) || "Must be 6-30 chars, lowercase letters, digits, hyphens",
      });
      const s = ui.spinner(`Creating project ${projectId}...`);
      try {
        await gc.createProject(projectId);
        s.succeed(`Project ${chalk.cyan(projectId)} created`);
      } catch (err) {
        s.fail("Failed to create project");
        throw err;
      }
    } else {
      const s = ui.spinner("Fetching projects...");
      const projects = await gc.listProjects();
      s.stop();

      if (projects.length === 0) {
        throw new Error("No projects found. Create one at https://console.cloud.google.com");
      }

      projectId = await select({
        message: "Select a project:",
        choices: projects.map((p) => ({
          name: `${p.projectId} (${p.name})`,
          value: p.projectId,
        })),
      });
    }
  }

  if (!projectId) {
    throw new Error("No project selected. Use --project flag or run interactively.");
  }

  await gc.setProject(projectId);
  ui.success(`Project set to ${chalk.cyan(projectId)}`);
  summaryLines.push(`Project: ${projectId}`);

  // ── Step 4: Billing check ─────────────────────────────
  ui.step(4, TOTAL_STEPS, "Checking billing status");

  const s4 = ui.spinner("Checking billing...");
  const billing = await gc.isBillingEnabled(projectId);
  if (billing) {
    s4.succeed("Billing is enabled");
  } else {
    s4.warn("Billing is not enabled");
    ui.warn("Some APIs (Chat, Keep, Classroom) may require billing.");
    ui.dim(`Enable at: https://console.cloud.google.com/billing/linkedaccount?project=${projectId}`);
    summaryLines.push("⚠ Billing: not enabled (some APIs may not work)");
  }

  // ── Step 5: Enable APIs ───────────────────────────────
  ui.step(5, TOTAL_STEPS, "Enabling Workspace APIs");

  const { enabled, skipped, failed } = await enableAllApis(projectId);
  if (enabled.length > 0) summaryLines.push(`APIs enabled: ${enabled.length}`);
  if (skipped.length > 0) summaryLines.push(`APIs already enabled: ${skipped.length}`);
  if (failed.length > 0) summaryLines.push(`APIs failed: ${failed.join(", ")}`);

  // ── Step 6: OAuth consent screen ──────────────────────
  ui.step(6, TOTAL_STEPS, "Configuring OAuth consent screen");

  let appName = "My Workspace App";
  if (!opts.nonInteractive) {
    appName = await input({
      message: "App name for OAuth consent screen:",
      default: appName,
    });
  }

  try {
    await configureConsentScreen(projectId, appName);
  } catch {
    ui.warn("Consent screen may need manual configuration");
  }

  // ── Step 7: Create OAuth credentials ──────────────────
  ui.step(7, TOTAL_STEPS, "Creating OAuth credentials");

  const credPath = await createOAuthCredentials(projectId, outputDir);
  summaryLines.push(`Credentials: ${credPath}`);

  // ── Step 8: Optional OAuth flow ───────────────────────
  ui.step(8, TOTAL_STEPS, "Initial OAuth token flow (optional)");

  let shouldRunOAuth = false;
  if (!opts.nonInteractive) {
    shouldRunOAuth = await confirm({
      message: "Run OAuth flow now to get a refresh token?",
      default: false,
    });
  }

  if (shouldRunOAuth) {
    const tokenPath = await runOAuthFlow(credPath, outputDir);
    if (tokenPath) {
      summaryLines.push(`Token: ${tokenPath}`);
    }
  } else {
    ui.dim("Skipped. You can run the OAuth flow later with your app.");
  }

  // ── Summary ───────────────────────────────────────────
  summaryLines.push("");
  summaryLines.push(chalk.bold("Next steps:"));
  summaryLines.push(`  1. Use credentials.json in your app`);
  summaryLines.push(`  2. See Google's client library quickstarts`);
  summaryLines.push(`  3. ${chalk.dim("https://developers.google.com/workspace/guides/get-started")}`);

  ui.summary(summaryLines);
}
