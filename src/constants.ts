export const WORKSPACE_APIS = [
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
  { id: "classroom.googleapis.com", name: "Classroom API" },
] as const;

export const DEFAULT_SCOPES = [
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
  "https://www.googleapis.com/auth/classroom.courses.readonly",
];

export const OAUTH_REDIRECT_PORT = 8085;
export const OAUTH_REDIRECT_URI = `http://localhost:${OAUTH_REDIRECT_PORT}`;
