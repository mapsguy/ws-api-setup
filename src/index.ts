import { initCommand } from "./commands/init.js";
import * as ui from "./lib/ui.js";

function parseArgs(argv: string[]) {
  const args = argv.slice(2);
  const flags: Record<string, string | boolean> = {};
  const positional: string[] = [];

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
  ${"\x1b[1m"}ws-api-setup${"\x1b[0m"} — Automate Google Workspace API setup

  ${"\x1b[1m"}Usage:${"\x1b[0m"}
    ws-api-setup init [options]

  ${"\x1b[1m"}Options:${"\x1b[0m"}
    --project <id>       Use a specific GCP project
    --output-dir <dir>   Where to save credentials (default: .)
    --non-interactive     Skip prompts (for CI)
    --verbose            Log every gcloud command and API call
    --help, -h           Show this help
    --version, -v        Show version

  ${"\x1b[1m"}Examples:${"\x1b[0m"}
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
        project: flags.project as string | undefined,
        outputDir: flags.outputDir as string | undefined,
      });
    } catch (err) {
      ui.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    }
  } else {
    ui.error(`Unknown command: ${command}`);
    printHelp();
    process.exit(1);
  }
}

main();
