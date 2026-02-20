# ws-api-setup

Automate Google Workspace API setup for developers. One command to go from zero to a fully configured GCP project with all Workspace APIs enabled and OAuth credentials ready.

## What it does

1. **Checks for gcloud CLI** — offers to install if missing
2. **Authenticates** — runs `gcloud auth login` if needed
3. **Creates/selects GCP project** — interactive picker or `--project` flag
4. **Checks billing** — warns if not enabled
5. **Enables 14 Workspace APIs** — Gmail, Drive, Calendar, Docs, Sheets, Slides, People, Tasks, Admin SDK, Chat, Forms, Keep, Apps Script, Classroom
6. **Configures OAuth consent screen** — sets app name and support email
7. **Creates OAuth 2.0 credentials** — Desktop app type, saves `credentials.json`
8. **Optional OAuth flow** — gets refresh token, saves `token.json`

## Install & Run

```bash
# Run directly with npx (no install needed)
npx ws-api-setup init

# Or install globally
npm install -g ws-api-setup
ws-api-setup init
```

## Options

```
ws-api-setup init [options]

--project <id>       Use a specific GCP project
--output-dir <dir>   Where to save credentials (default: current directory)
--non-interactive    Skip all prompts (for CI/automation)
--help, -h           Show help
--version, -v        Show version
```

## Examples

```bash
# Interactive setup (recommended for first time)
ws-api-setup init

# Non-interactive with specific project
ws-api-setup init --non-interactive --project my-workspace-app

# Save credentials to a specific directory
ws-api-setup init --output-dir ./config
```

## Prerequisites

- [Google Cloud SDK (gcloud)](https://cloud.google.com/sdk/docs/install) — the CLI will offer to install it if missing
- A Google account with permission to create GCP projects
- Billing enabled on the project (required for some APIs)

## Development

```bash
npm install
npm run build
node dist/index.js init
```

## Resume-friendly

Re-running `ws-api-setup init` on an existing project is safe — it skips already-enabled APIs, existing credentials, and existing tokens.

## License

MIT
