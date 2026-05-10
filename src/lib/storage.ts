import fs from "fs";
import path from "path";
import { Project, WorkItem, Settings } from "./types";

const DATA_DIR    = path.join(process.cwd(), "data");
const PROJECTS_DIR = path.join(DATA_DIR, "projects");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");

function ensure(dir: string) { fs.mkdirSync(dir, { recursive: true }); }

// ─── Projects ────────────────────────────────────────────────────────────────

export function listProjects(): Project[] {
  ensure(PROJECTS_DIR);
  return fs.readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => readJsonFile<Project>(path.join(PROJECTS_DIR, d.name, "project.json")))
    .filter(Boolean) as Project[];
}

export function getProject(id: string): Project | null {
  return readJsonFile<Project>(path.join(PROJECTS_DIR, id, "project.json"));
}

export function saveProject(project: Project): void {
  const dir = path.join(PROJECTS_DIR, project.id);
  ensure(dir);
  writeJsonFile(path.join(dir, "project.json"), project);
}

export function deleteProject(id: string): void {
  const dir = path.join(PROJECTS_DIR, id);
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true });
}

// ─── Work Items ───────────────────────────────────────────────────────────────

function itemsDir(projectId: string) {
  return path.join(PROJECTS_DIR, projectId, "items");
}

export function listWorkItems(projectId: string): WorkItem[] {
  const dir = itemsDir(projectId);
  ensure(dir);
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => readJsonFile<WorkItem>(path.join(dir, d.name, "item.json")))
    .filter(Boolean) as WorkItem[];
}

export function getWorkItem(projectId: string, itemId: string): WorkItem | null {
  return readJsonFile<WorkItem>(path.join(itemsDir(projectId), itemId, "item.json"));
}

export function saveWorkItem(item: WorkItem): void {
  const dir = path.join(itemsDir(item.projectId), item.id);
  ensure(dir);
  writeJsonFile(path.join(dir, "item.json"), item);

  // Mirror step content as markdown for spec-kit compatibility
  for (const [stepId, step] of Object.entries(item.steps)) {
    if (step?.content) {
      fs.writeFileSync(path.join(dir, `${stepId}.md`), step.content, "utf8");
    }
  }
}

export function deleteWorkItem(projectId: string, itemId: string): void {
  const dir = path.join(itemsDir(projectId), itemId);
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true });
}

// ─── Settings ────────────────────────────────────────────────────────────────

export function getSettings(): Settings {
  if (!fs.existsSync(SETTINGS_FILE)) {
    return {
      anthropicApiKey:    process.env.ANTHROPIC_API_KEY ?? "",
      confluenceBaseUrl:  process.env.CONFLUENCE_BASE_URL ?? "",
      confluenceEmail:    process.env.CONFLUENCE_EMAIL ?? "",
      confluenceApiToken: process.env.CONFLUENCE_API_TOKEN ?? "",
      confluenceSpaceKey: process.env.CONFLUENCE_SPACE_KEY ?? "DEV",
      teamsWebhookUrl:    process.env.TEAMS_WEBHOOK_URL ?? "",
      defaultActors:      {},
    };
  }
  const saved = readJsonFile<Partial<Settings>>(SETTINGS_FILE) ?? {};
  return {
    anthropicApiKey:    saved.anthropicApiKey    ?? process.env.ANTHROPIC_API_KEY    ?? "",
    confluenceBaseUrl:  saved.confluenceBaseUrl  ?? process.env.CONFLUENCE_BASE_URL  ?? "",
    confluenceEmail:    saved.confluenceEmail    ?? process.env.CONFLUENCE_EMAIL     ?? "",
    confluenceApiToken: saved.confluenceApiToken ?? process.env.CONFLUENCE_API_TOKEN ?? "",
    confluenceSpaceKey: saved.confluenceSpaceKey ?? process.env.CONFLUENCE_SPACE_KEY ?? "DEV",
    teamsWebhookUrl:    saved.teamsWebhookUrl    ?? process.env.TEAMS_WEBHOOK_URL    ?? "",
    defaultActors:      saved.defaultActors      ?? {},
  };
}

export function saveSettings(settings: Settings): void {
  ensure(DATA_DIR);
  writeJsonFile(SETTINGS_FILE, settings);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function readJsonFile<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  try { return JSON.parse(fs.readFileSync(filePath, "utf8")) as T; }
  catch { return null; }
}

function writeJsonFile(filePath: string, data: unknown): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}
