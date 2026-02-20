import { gcloudRaw, gcloud } from "./gcloud.js";
import { WORKSPACE_APIS } from "../constants.js";
import * as ui from "./ui.js";

/** Get list of already-enabled API service names */
export async function getEnabledApis(projectId: string): Promise<Set<string>> {
  try {
    const out = await gcloud(["services", "list", "--enabled", "--project", projectId]);
    const services = JSON.parse(out) as Array<{ config: { name: string } }>;
    return new Set(services.map((s) => s.config.name));
  } catch {
    return new Set();
  }
}

/** Enable all Workspace APIs, skipping already-enabled ones */
export async function enableAllApis(projectId: string): Promise<{ enabled: string[]; skipped: string[]; failed: string[] }> {
  const alreadyEnabled = await getEnabledApis(projectId);
  const enabled: string[] = [];
  const skipped: string[] = [];
  const failed: string[] = [];

  for (const api of WORKSPACE_APIS) {
    if (alreadyEnabled.has(api.id)) {
      skipped.push(api.name);
      ui.dim(`${api.name} — already enabled`);
      continue;
    }

    const s = ui.spinner(`Enabling ${api.name}...`);
    try {
      await gcloudRaw(["services", "enable", api.id, "--project", projectId]);
      s.succeed(`${api.name} enabled`);
      enabled.push(api.name);
    } catch (err) {
      s.fail(`${api.name} — failed`);
      const msg = err instanceof Error ? err.message : String(err);
      ui.dim(msg.slice(0, 200));
      failed.push(api.name);
    }
  }

  return { enabled, skipped, failed };
}
