import chalk from "chalk";
import ora, { type Ora } from "ora";

export function banner() {
  console.log();
  console.log(chalk.bold.blue("  ┌────────────────────────────────────────────┐"));
  console.log(chalk.bold.blue("  │") + chalk.bold("   🔧 ws-api-setup — Workspace API Setup     ") + chalk.bold.blue("│"));
  console.log(chalk.bold.blue("  └────────────────────────────────────────────┘"));
  console.log();
}

export function step(n: number, total: number, msg: string) {
  console.log(chalk.dim(`\n[${n}/${total}]`) + " " + chalk.bold(msg));
}

export function success(msg: string) {
  console.log(chalk.green("  ✔ ") + msg);
}

export function warn(msg: string) {
  console.log(chalk.yellow("  ⚠ ") + msg);
}

export function error(msg: string) {
  console.log(chalk.red("  ✖ ") + msg);
}

export function info(msg: string) {
  console.log(chalk.blue("  ℹ ") + msg);
}

export function dim(msg: string) {
  console.log(chalk.dim("    " + msg));
}

export function spinner(text: string): Ora {
  return ora({ text, indent: 2 }).start();
}

export function summary(lines: string[]) {
  console.log();
  console.log(chalk.bold.green("  ┌─────────────────────────────────────┐"));
  console.log(chalk.bold.green("  │") + chalk.bold("          ✅ Setup Complete!           ") + chalk.bold.green("│"));
  console.log(chalk.bold.green("  └─────────────────────────────────────┘"));
  console.log();
  for (const line of lines) {
    console.log("  " + line);
  }
  console.log();
}
