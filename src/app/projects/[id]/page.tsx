"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Project, WorkItem, WORK_ITEM_TYPE_CONFIG, WorkItemType, ACTOR_CONFIG, ActorRole, PRIORITY_CONFIG, PROJECT_DOC_CONFIG } from "@/lib/types";
import { getWorkflow, computeStepStatus } from "@/lib/workflow";
import { useRole } from "@/context/RoleContext";
import { cn, formatRelative, formatDate } from "@/lib/utils";
import ProjectDocPanel from "@/components/ProjectDocPanel";
import {
  ArrowLeft, Plus, Loader2, ArrowRight, Clock,
  Users, ChevronDown, ChevronUp, Pencil, Check, X, GitBranch, RotateCcw,
} from "lucide-react";

type TreeNode = { name: string; type: "file" | "dir"; children?: TreeNode[] };

const ROLES: ActorRole[] = ["pm", "ux", "ui", "architect", "developer", "qa", "security"];

type ProjectData = { project: Project; items: WorkItem[] };
const ITEM_TYPES: WorkItemType[] = ["feature", "change_request", "bug", "spike"];

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { getRoleForProject, setProjectRole } = useRole();
  const currentRole = getRoleForProject(id);

  const [rolePickerOpen, setRolePickerOpen] = useState(false);
  const [data, setData] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTeam, setShowTeam] = useState(false);
  const [editingTeam, setEditingTeam] = useState(false);
  const [draftActors, setDraftActors] = useState<Project["actors"]>({});
  const [savingTeam, setSavingTeam] = useState(false);
  const [activeType, setActiveType] = useState<WorkItemType | "all">("all");
  const [editingRepo, setEditingRepo] = useState(false);
  const [draftRepo, setDraftRepo] = useState("");
  const [repoStatus, setRepoStatus] = useState<"idle" | "checking" | "ok" | "error">("idle");
  const [savingRepo, setSavingRepo] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<{ committed: string[]; sha: string } | null>(null);
  const [exportError, setExportError] = useState("");
  const [creatingItems, setCreatingItems] = useState(false);
  const [createResult, setCreateResult] = useState<Array<{ id: string; name: string }> | null>(null);
  const [createError, setCreateError] = useState("");
  const [specTree, setSpecTree] = useState<TreeNode[] | null>(null);
  const [specTreeLoading, setSpecTreeLoading] = useState(false);

  async function refreshSpecTree() {
    if (!data?.project.repoPath) return;
    setSpecTreeLoading(true);
    const res = await fetch(`/api/projects/${id}/spec-tree`);
    const json = await res.json();
    setSpecTree(json.tree ?? null);
    setSpecTreeLoading(false);
  }

  useEffect(() => {
    fetch(`/api/projects/${id}`)
      .then((r) => r.json())
      .then((d: ProjectData) => {
        setData(d);
        setLoading(false);
        if (d.project.repoPath) {
          setSpecTreeLoading(true);
          fetch(`/api/projects/${id}/spec-tree`)
            .then((r) => r.json())
            .then((json) => { setSpecTree(json.tree ?? null); setSpecTreeLoading(false); });
        }
      });
  }, [id]);

  function startEditTeam() {
    setDraftActors(JSON.parse(JSON.stringify(data!.project.actors)));
    setEditingTeam(true);
  }

  function setDraftActor(role: ActorRole, field: "name" | "email", value: string) {
    setDraftActors((prev) => ({
      ...prev,
      [role]: { ...(prev[role] ?? { name: "", email: "", role }), [field]: value, role },
    }));
  }

  async function saveTeam() {
    setSavingTeam(true);
    const cleaned: Project["actors"] = {};
    for (const role of ROLES) {
      const a = draftActors[role];
      if (a?.name?.trim() || a?.email?.trim()) {
        cleaned[role] = { name: a.name.trim(), email: a.email.trim(), role };
      }
    }
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actors: cleaned }),
    });
    const updated: Project = await res.json();
    setData((prev) => prev ? { ...prev, project: updated } : prev);
    setEditingTeam(false);
    setSavingTeam(false);
  }

  async function saveRepo() {
    setSavingRepo(true);
    setRepoStatus("checking");
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repoPath: draftRepo.trim() || null }),
    });
    const updated: Project = await res.json();
    if (draftRepo.trim()) {
      const check = await fetch(`/api/projects/${id}/repo-check`, { method: "POST" });
      setRepoStatus(check.ok ? "ok" : "error");
    } else {
      setRepoStatus("idle");
    }
    setData((prev) => prev ? { ...prev, project: updated } : prev);
    setEditingRepo(false);
    setSavingRepo(false);
  }

  async function handleExport() {
    setExporting(true);
    setExportError("");
    setExportResult(null);
    try {
      const res = await fetch(`/api/projects/${id}/export`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Export failed");
      setExportResult(data);
    } catch (e: unknown) {
      setExportError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(false);
    }
  }

  function updateProject(updated: Project) {
    setData((prev) => prev ? { ...prev, project: updated } : prev);
  }

  async function createItemsFromRoadmap() {
    setCreatingItems(true);
    setCreateError("");
    setCreateResult(null);
    try {
      const res = await fetch(`/api/projects/${id}/roadmap`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create-items" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to create items");
      setCreateResult(json.created);
      // Refresh items list
      const refreshed = await fetch(`/api/projects/${id}`).then((r) => r.json());
      setData(refreshed);
    } catch (e: unknown) {
      setCreateError(e instanceof Error ? e.message : "Failed");
    } finally {
      setCreatingItems(false);
    }
  }

  if (loading || !data) {
    return <div className="flex items-center justify-center h-64 text-slate-400 text-sm">Loading…</div>;
  }

  const { project, items } = data;
  const filteredItems = activeType === "all" ? items : items.filter((i) => i.type === activeType);
  const assignedCount = ROLES.filter((r) => project.actors[r]?.name).length;

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between gap-4 max-w-5xl mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/projects" className="text-slate-400 hover:text-slate-700 shrink-0">
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0">
              <h1 className="font-bold text-slate-900 text-lg truncate">{project.name}</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                {formatDate(project.createdAt)} · {items.length} item{items.length !== 1 ? "s" : ""}
                {project.techStack && ` · ${project.techStack}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setRolePickerOpen(!rolePickerOpen)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors",
                  ACTOR_CONFIG[currentRole].bg,
                  ACTOR_CONFIG[currentRole].color,
                  ACTOR_CONFIG[currentRole].border,
                )}
              >
                {ACTOR_CONFIG[currentRole].short}
                <span className="font-normal opacity-70 hidden sm:inline">{ACTOR_CONFIG[currentRole].label}</span>
                <ChevronDown size={11} className={cn("transition-transform", rolePickerOpen && "rotate-180")} />
              </button>
              {rolePickerOpen && (
                <div className="absolute top-full right-0 mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <p className="text-[10px] text-slate-400 px-3 pt-2 pb-1 uppercase tracking-wider font-medium">My role here</p>
                  {ROLES.map((role) => {
                    const c = ACTOR_CONFIG[role];
                    const active = currentRole === role;
                    return (
                      <button
                        type="button"
                        key={role}
                        onClick={() => { setProjectRole(id, role); setRolePickerOpen(false); }}
                        className={cn(
                          "w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors",
                          active ? "bg-slate-50 font-semibold" : "hover:bg-slate-50 text-slate-700"
                        )}
                      >
                        <span className={cn("text-[10px] font-bold w-8 text-center px-1 py-0.5 rounded", c.bg, c.color)}>
                          {c.short}
                        </span>
                        {c.label}
                        {active && <Check size={12} className="ml-auto text-blue-500" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => { setShowTeam(!showTeam); if (!showTeam) setEditingTeam(false); }}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Users size={14} />
              Team
              {assignedCount > 0 && (
                <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded-full font-semibold">
                  {assignedCount}/{ROLES.length}
                </span>
              )}
              {showTeam ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            <Link
              href={`/projects/${id}/items/new`}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus size={14} />
              New Item
            </Link>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-8 py-6 space-y-6">

          {/* Team panel */}
          {showTeam && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-800 text-sm">Team</h3>
                  <span className="text-xs text-slate-400">
                    {assignedCount === 0 ? "No members assigned" : `${assignedCount} of ${ROLES.length} roles filled`}
                  </span>
                </div>
                {!editingTeam ? (
                  <button type="button" onClick={startEditTeam}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors font-medium">
                    <Pencil size={12} /> Edit team
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setEditingTeam(false)}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 text-slate-500 hover:text-slate-700 transition-colors">
                      <X size={12} /> Cancel
                    </button>
                    <button type="button" onClick={saveTeam} disabled={savingTeam}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-colors font-medium">
                      {savingTeam ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                      Save
                    </button>
                  </div>
                )}
              </div>
              {editingTeam ? (
                <div className="p-5 space-y-3">
                  <p className="text-xs text-slate-500 mb-4">
                    Assign team members to each role. Names and emails are used in handoff notifications.
                    New work items will inherit this team automatically.
                  </p>
                  {ROLES.map((role) => {
                    const c = ACTOR_CONFIG[role];
                    const draft = draftActors[role];
                    return (
                      <div key={role} className="flex items-center gap-3">
                        <span className={cn("text-xs font-bold px-2 py-1 rounded border w-20 shrink-0 text-center", c.bg, c.color, c.border)}>
                          {c.short}
                        </span>
                        <span className="text-xs text-slate-500 w-28 shrink-0 hidden sm:block">{c.label}</span>
                        <input value={draft?.name ?? ""} onChange={(e) => setDraftActor(role, "name", e.target.value)}
                          placeholder="Full name"
                          className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 min-w-0" />
                        <input value={draft?.email ?? ""} onChange={(e) => setDraftActor(role, "email", e.target.value)}
                          placeholder="email@company.com" type="email"
                          className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 min-w-0" />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-5">
                  {ROLES.map((role) => {
                    const actor = project.actors[role];
                    const c = ACTOR_CONFIG[role];
                    return (
                      <div key={role} className={cn("rounded-lg p-3 border", c.bg, c.border)}>
                        <p className={cn("text-xs font-semibold mb-1.5", c.color)}>{c.label}</p>
                        {actor?.name ? (
                          <>
                            <p className="text-sm font-medium text-slate-800 truncate">{actor.name}</p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">{actor.email || "—"}</p>
                          </>
                        ) : (
                          <button type="button" onClick={startEditTeam}
                            className="text-xs text-slate-400 italic hover:text-blue-500 transition-colors">
                            + Assign
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Project documents */}
          <ProjectDocPanel docKey="prd"          doc={project.prd}          config={PROJECT_DOC_CONFIG.prd}          project={project} currentRole={currentRole} onUpdate={updateProject} />
          <ProjectDocPanel docKey="constitution" doc={project.constitution} config={PROJECT_DOC_CONFIG.constitution} project={project} currentRole={currentRole} onUpdate={updateProject} />
          <ProjectDocPanel docKey="analysis"     doc={project.analysis}     config={PROJECT_DOC_CONFIG.analysis}     project={project} currentRole={currentRole} onUpdate={updateProject} />
          <ProjectDocPanel docKey="plan"         doc={project.plan}         config={PROJECT_DOC_CONFIG.plan}         project={project} currentRole={currentRole} onUpdate={updateProject} />
          <ProjectDocPanel docKey="roadmap"     doc={project.roadmap}     config={PROJECT_DOC_CONFIG.roadmap}     project={project} currentRole={currentRole} onUpdate={updateProject} />

          {/* Create work items from roadmap */}
          {project.roadmap?.content && (
            <div className="bg-white rounded-xl border border-slate-200 px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Create Work Items from Roadmap</p>
                  <p className="text-xs text-slate-400 mt-0.5">Auto-create feature and spike items from the roadmap's feature list</p>
                </div>
                <button
                  type="button"
                  onClick={createItemsFromRoadmap}
                  disabled={creatingItems}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors shrink-0"
                >
                  {creatingItems ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  Create Work Items
                </button>
              </div>
              {createResult && (
                <div className="mt-3 border-t border-emerald-100 pt-3 flex items-start gap-2">
                  <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-emerald-700 font-medium">{createResult.length} work item{createResult.length !== 1 ? "s" : ""} created</p>
                </div>
              )}
              {createError && (
                <div className="mt-3 border-t border-red-100 pt-3 text-xs text-red-600">{createError}</div>
              )}
            </div>
          )}

          {/* Spec file tree */}
          {project.repoPath && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <GitBranch size={14} className="text-slate-400" />
                  <span className="text-sm font-semibold text-slate-700">.specify/</span>
                  <span className="text-xs text-slate-400">spec artifacts in repo</span>
                </div>
                <button type="button" onClick={refreshSpecTree} disabled={specTreeLoading}
                  className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 transition-colors">
                  {specTreeLoading ? <Loader2 size={11} className="animate-spin" /> : <RotateCcw size={11} />}
                  Refresh
                </button>
              </div>
              {specTree === null && !specTreeLoading && (
                <p className="px-5 py-3 text-xs text-slate-400 italic">No .specify/ folder found — generate and export specs to populate this.</p>
              )}
              {specTree !== null && (
                <div className="px-5 py-3 font-mono text-xs text-slate-600 space-y-0.5 max-h-80 overflow-y-auto">
                  <SpecTreeNode nodes={specTree} indent={0} />
                </div>
              )}
            </div>
          )}

          {/* Repository */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-2 min-w-0">
                <GitBranch size={15} className={project.repoPath ? "text-emerald-500" : "text-slate-400"} />
                <span className="text-sm font-semibold text-slate-700">Code repository</span>
                {project.repoPath && !editingRepo && (
                  <span className="text-xs text-slate-400 font-mono truncate max-w-xs">{project.repoPath}</span>
                )}
                {!project.repoPath && !editingRepo && (
                  <span className="text-xs text-slate-400 italic">Not linked — specs won't sync to git</span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {repoStatus === "ok" && <span className="text-[11px] text-emerald-600 font-medium">✓ Valid git repo</span>}
                {repoStatus === "error" && <span className="text-[11px] text-red-500 font-medium">✗ Not a git repo</span>}
                {project.repoPath && !editingRepo && (
                  <button type="button" onClick={handleExport} disabled={exporting}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors">
                    {exporting ? <Loader2 size={12} className="animate-spin" /> : <GitBranch size={12} />}
                    Export to Git
                  </button>
                )}
                {!editingRepo ? (
                  <button type="button" onClick={() => { setDraftRepo(project.repoPath ?? ""); setEditingRepo(true); setRepoStatus("idle"); }}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors font-medium">
                    <Pencil size={12} />
                    {project.repoPath ? "Change" : "Link repo"}
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setEditingRepo(false)} className="flex items-center gap-1 text-xs px-2 py-1.5 text-slate-500">
                      <X size={12} /> Cancel
                    </button>
                    <button type="button" onClick={saveRepo} disabled={savingRepo}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-medium">
                      {savingRepo ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                      Save
                    </button>
                  </div>
                )}
              </div>
            </div>
            {exportResult && (
              <div className="border-t border-emerald-100 bg-emerald-50 px-5 py-3 flex items-start gap-2">
                <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-emerald-800">
                    Committed to git <span className="font-mono">{exportResult.sha}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {exportResult.committed.map((f) => (
                      <span key={f} className="text-[10px] font-mono bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">{f}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {exportError && (
              <div className="border-t border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700">{exportError}</div>
            )}
            {editingRepo && (
              <div className="border-t border-slate-100 px-5 py-4 space-y-3">
                <p className="text-xs text-slate-500">
                  Absolute path to a local git repo. Specs sync to <code className="bg-slate-100 px-1 rounded">{"{repo}/.speckit/{item}/{step}.md"}</code>.
                </p>
                <input value={draftRepo} onChange={(e) => setDraftRepo(e.target.value)}
                  placeholder="/Users/you/projects/my-app"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-400" />
              </div>
            )}
          </div>

          {/* Work items */}
          <div>
            <div className="flex items-center gap-1 mb-4 overflow-x-auto">
              <button type="button" onClick={() => setActiveType("all")}
                className={cn("px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors",
                  activeType === "all" ? "bg-slate-800 text-white" : "text-slate-500 hover:text-slate-700 hover:bg-slate-100")}>
                All ({items.length})
              </button>
              {ITEM_TYPES.map((t) => {
                const conf = WORK_ITEM_TYPE_CONFIG[t];
                const count = items.filter((i) => i.type === t).length;
                return (
                  <button type="button" key={t} onClick={() => setActiveType(t)}
                    className={cn("px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors",
                      activeType === t ? cn(conf.bg, conf.color, "border", conf.border) : "text-slate-500 hover:text-slate-700 hover:bg-slate-100")}>
                    {conf.label} ({count})
                  </button>
                );
              })}
            </div>

            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-slate-200 rounded-xl">
                <p className="text-sm text-slate-500 mb-3">No items yet</p>
                <Link href={`/projects/${id}/items/new`}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors">
                  <Plus size={14} /> Add first item
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredItems
                  .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
                  .map((item) => <WorkItemRow key={item.id} item={item} projectId={id} />)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SpecTreeNode({ nodes, indent }: { nodes: TreeNode[]; indent: number }) {
  return (
    <>
      {nodes.map((node) => (
        <div key={node.name}>
          <div className="flex items-center gap-1.5" style={{ paddingLeft: `${indent * 16}px` }}>
            {node.type === "dir" ? (
              <span className="text-slate-500 font-semibold">{node.name}/</span>
            ) : (
              <>
                <span className="text-slate-300 select-none">─</span>
                <span className={
                  node.name.endsWith(".md") ? "text-blue-600" :
                  node.name.endsWith(".json") ? "text-amber-600" :
                  "text-slate-500"
                }>{node.name}</span>
              </>
            )}
          </div>
          {node.children && node.children.length > 0 && (
            <SpecTreeNode nodes={node.children} indent={indent + 1} />
          )}
        </div>
      ))}
    </>
  );
}

function WorkItemRow({ item, projectId }: { item: WorkItem; projectId: string }) {
  const workflow = getWorkflow(item.type);
  const approvedCount = workflow.filter((s) => item.steps[s.id]?.status === "approved").length;
  const typeConf = WORK_ITEM_TYPE_CONFIG[item.type];
  const priorityConf = item.priority ? PRIORITY_CONFIG[item.priority] : null;

  const activeStep = workflow.find((s) => {
    const st = computeStepStatus(item, s.id);
    return st === "in_progress" || st === "submitted" || st === "open";
  });

  return (
    <Link href={`/projects/${projectId}/items/${item.id}`}
      className="flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 border", typeConf.bg, typeConf.color, typeConf.border)}>
            {typeConf.label}
          </span>
          {priorityConf && (
            <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0", priorityConf.bg, priorityConf.color)}>
              {priorityConf.label}
            </span>
          )}
          <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">{item.name}</p>
          {activeStep && <span className="text-[10px] text-slate-400 font-medium shrink-0">→ {activeStep.shortLabel}</span>}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-0.5 max-w-[120px]">
            {workflow.map((s) => {
              const st = item.steps[s.id]?.status;
              return (
                <div key={s.id} title={s.shortLabel} className={cn("flex-1 h-1 rounded-full",
                  st === "approved" ? "bg-emerald-400" : st === "submitted" ? "bg-amber-400" : st === "in_progress" ? "bg-blue-400" : "bg-slate-200"
                )} />
              );
            })}
          </div>
          <span className="text-[11px] text-slate-400">{approvedCount}/{workflow.length} approved</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-xs text-slate-400 flex items-center gap-1">
          <Clock size={11} />
          {formatRelative(item.updatedAt)}
        </span>
        <ArrowRight size={14} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
      </div>
    </Link>
  );
}
