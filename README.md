# ws-api-setup

**Zero to Google Workspace API in one command.** No more clicking through 16 pages of Cloud Console to enable APIs one by one.

## Quick Start

```bash
npx ws-api-setup init
```

That's it. The CLI walks you through everything:

1. Checks for `gcloud` CLI (installs if missing)
2. Logs you into Google Cloud
3. Creates a GCP project (or uses an existing one)
4. Enables **all 14 Workspace APIs** in one shot
5. Sets up the OAuth consent screen
6. Creates OAuth 2.0 credentials (`credentials.json`)
7. Optionally runs the OAuth flow to get a refresh token (`token.json`)

## What APIs?

All of them:

| API | Service |
|-----|---------|
| Gmail | `gmail.googleapis.com` |
| Google Drive | `drive.googleapis.com` |
| Google Calendar | `calendar-json.googleapis.com` |
| Google Docs | `docs.googleapis.com` |
| Google Sheets | `sheets.googleapis.com` |
| Google Slides | `slides.googleapis.com` |
| Google People (Contacts) | `people.googleapis.com` |
| Google Tasks | `tasks.googleapis.com` |
| Admin SDK | `admin.googleapis.com` |
| Google Chat | `chat.googleapis.com` |
| Google Forms | `forms.googleapis.com` |
| Google Keep | `keep.googleapis.com` |
| Apps Script | `script.googleapis.com` |
| Google Classroom | `classroom.googleapis.com` |

## Installation

```bash
# Run directly (no install)
npx ws-api-setup init

# Or install globally
npm install -g ws-api-setup
ws-api-setup init
```

## Options

```
ws-api-setup init [options]

  --project <id>       Use a specific GCP project (skip project selection)
  --output-dir <dir>   Where to save credentials.json (default: .)
  --non-interactive    Skip all prompts (great for CI)
  --verbose            Log every gcloud command and API call (for debugging)
  --help, -h           Show help
  --version, -v        Show version
```

## Examples

```bash
# First time? Just run it interactively
ws-api-setup init

# Already have a project?
ws-api-setup init --project my-workspace-app

# CI/automation mode
ws-api-setup init --non-interactive --project my-workspace-app --output-dir ./config

# Something stuck? See what's happening
ws-api-setup init --verbose
```

## Prerequisites

- **Node.js 18+**
- **Google Cloud SDK (`gcloud`)** — the CLI will offer to install it if it's missing
- A Google account with permission to create GCP projects
- Billing enabled on the project (some APIs like Chat and Keep require it)

## Re-run friendly

Already set things up partially? Just run it again. The CLI skips:
- APIs that are already enabled
- Consent screen if already configured
- `credentials.json` if it already exists
- `token.json` if it already exists

## After Setup

You'll have `credentials.json` (and optionally `token.json`) in your working directory. Use them with any Google API client library:

**Node.js:**
```js
const { google } = require('googleapis');
const credentials = require('./credentials.json');
// You're ready to go
```

**Python:**
```python
from google.oauth2.credentials import Credentials
creds = Credentials.from_authorized_user_file('token.json')
# You're ready to go
```

## Development

```bash
git clone https://github.com/YOUR_USERNAME/ws-api-setup.git
cd ws-api-setup
npm install
npm run build
node dist/index.js init
```

## Why?

Setting up Google Workspace APIs involves:
- Creating a GCP project
- Enabling each API individually (there are 14+ of them)
- Configuring an OAuth consent screen
- Creating OAuth credentials
- Downloading the credentials file
- Running an OAuth flow to get tokens

This does it all in ~60 seconds from your terminal.

## License

MIT
