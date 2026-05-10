import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { WorkItem, Project } from "./types";
import { getStep } from "./workflow";

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function specDir(repoPath: string, item: WorkItem): string {
  const num = String(item.specNumber ?? 0).padStart(3, "0");
  return path.join(repoPath, ".specify", "specs", `${num}-${slugify(item.name)}`);
}

export function syncStepToRepo(item: WorkItem, project: Project, stepId: string): void {
  if (!project.repoPath) return;
  const step = item.steps[stepId];
  if (!step?.content) return;
  try {
    const def = getStep(item.type, stepId);
    const filename = def?.repoFilename ?? `${stepId}.md`;
    const dir = specDir(project.repoPath, item);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, filename), step.content, "utf8");
  } catch {
    // Non-fatal
  }
}

export function syncAllStepsToRepo(item: WorkItem, project: Project): void {
  if (!project.repoPath) return;
  for (const stepId of Object.keys(item.steps)) {
    syncStepToRepo(item, project, stepId);
  }
}

export function commitApprovedStep(item: WorkItem, project: Project, stepId: string): void {
  if (!project.repoPath) return;
  try {
    const specRelPath = path.join(".specify", "specs", `${String(item.specNumber ?? 0).padStart(3, "0")}-${slugify(item.name)}`);
    execSync(`git -C "${project.repoPath}" add "${specRelPath}"`, { stdio: "pipe" });
    const msg = `spec(${item.type}): approve ${stepId} — ${item.name}`;
    // --allow-empty so the route never crashes even if there's nothing new to commit
    execSync(`git -C "${project.repoPath}" commit --allow-empty -m "${msg.replace(/"/g, "'")}"`, { stdio: "pipe" });
  } catch {
    // Non-fatal
  }
}

export function syncConstitutionToRepo(project: Project): void {
  if (!project.repoPath || !project.constitution?.content) return;
  const memDir = path.join(project.repoPath, ".specify", "memory");
  fs.mkdirSync(memDir, { recursive: true });
  fs.writeFileSync(path.join(memDir, "constitution.md"), project.constitution.content, "utf8");
}

export function syncPrdToRepo(project: Project): void {
  if (!project.repoPath || !project.prd?.content) return;
  const memDir = path.join(project.repoPath, ".specify", "memory");
  fs.mkdirSync(memDir, { recursive: true });
  fs.writeFileSync(path.join(memDir, "prd.md"), project.prd.content, "utf8");
}

export function syncAnalysisToRepo(project: Project): void {
  if (!project.repoPath || !project.analysis?.content) return;
  const memDir = path.join(project.repoPath, ".specify", "memory");
  fs.mkdirSync(memDir, { recursive: true });
  fs.writeFileSync(path.join(memDir, "analysis.md"), project.analysis.content, "utf8");
}

export function syncPlanToRepo(project: Project): void {
  if (!project.repoPath || !project.plan?.content) return;
  const memDir = path.join(project.repoPath, ".specify", "memory");
  fs.mkdirSync(memDir, { recursive: true });
  fs.writeFileSync(path.join(memDir, "plan.md"), project.plan.content, "utf8");
}

export function syncRoadmapToRepo(project: Project): void {
  if (!project.repoPath || !project.roadmap?.content) return;
  const memDir = path.join(project.repoPath, ".specify", "memory");
  fs.mkdirSync(memDir, { recursive: true });
  fs.writeFileSync(path.join(memDir, "roadmap.md"), project.roadmap.content, "utf8");
}

export function exportProjectToRepo(project: Project): { committed: string[]; sha: string } {
  if (!project.repoPath) throw new Error("No repository path configured for this project");

  const memDir = path.join(project.repoPath, ".specify", "memory");
  fs.mkdirSync(memDir, { recursive: true });

  const written: string[] = [];

  if (project.constitution?.content) {
    fs.writeFileSync(path.join(memDir, "constitution.md"), project.constitution.content, "utf8");
    written.push(".specify/memory/constitution.md");
  }
  if (project.prd?.content) {
    fs.writeFileSync(path.join(memDir, "prd.md"), project.prd.content, "utf8");
    written.push(".specify/memory/prd.md");
  }
  if (project.analysis?.content) {
    fs.writeFileSync(path.join(memDir, "analysis.md"), project.analysis.content, "utf8");
    written.push(".specify/memory/analysis.md");
  }
  if (project.plan?.content) {
    fs.writeFileSync(path.join(memDir, "plan.md"), project.plan.content, "utf8");
    written.push(".specify/memory/plan.md");
  }
  if (project.roadmap?.content) {
    fs.writeFileSync(path.join(memDir, "roadmap.md"), project.roadmap.content, "utf8");
    written.push(".specify/memory/roadmap.md");
  }

  if (written.length === 0) throw new Error("No project documents to export yet (generate PRD or Constitution first)");

  execSync(`git -C "${project.repoPath}" add .specify/`, { stdio: "pipe" });

  const msg = `spec: export project documents — ${project.name.replace(/"/g, "'")}`;
  execSync(`git -C "${project.repoPath}" commit --allow-empty -m "${msg}"`, { stdio: "pipe" });

  const sha = execSync(`git -C "${project.repoPath}" rev-parse --short HEAD`, { stdio: "pipe" })
    .toString()
    .trim();

  return { committed: written, sha };
}

export function isValidRepo(repoPath: string): boolean {
  try {
    execSync(`git -C "${repoPath}" rev-parse --is-inside-work-tree`, { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}
