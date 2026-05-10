import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getProject, saveProject, getSettings } from "./storage";
import { Project, ProjectDocConfig, ProjectDocApproval, ActorRole } from "./types";
import { sendProjectDocNotification } from "./notifications";

type DocKey = "prd" | "constitution" | "analysis" | "plan" | "roadmap";

type Body = {
  action?: string;
  content?: string;
  role?: ActorRole;
  approvalAction?: "approved" | "changes_requested";
  comment?: string;
  actorName?: string;
};

export async function handleProjectDoc(
  projectId: string,
  docKey: DocKey,
  config: ProjectDocConfig,
  body: Body,
  syncFn: (project: Project) => void,
  generateFn: (project: Project, apiKey: string) => Promise<string>,
): Promise<NextResponse> {
  const project = getProject(projectId);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const now = new Date().toISOString();

  if (body.action === "save" && body.content !== undefined) {
    const existing = project[docKey];
    const updated = {
      ...project,
      updatedAt: now,
      [docKey]: {
        ...(existing ?? {}),
        content: body.content,
        updatedAt: now,
        updatedBy: body.role ?? existing?.updatedBy,
        createdAt: existing?.createdAt ?? now,
        createdBy: existing?.createdBy ?? body.role,
      },
    };
    saveProject(updated);
    syncFn(updated);
    return NextResponse.json(updated);
  }

  if (body.action === "submit") {
    const doc = project[docKey];
    if (!doc?.content) return NextResponse.json({ error: "No content to submit" }, { status: 400 });
    if (config.approvers.length === 0) return NextResponse.json({ error: "No approvers defined for this document" }, { status: 400 });

    const updated = {
      ...project,
      updatedAt: now,
      [docKey]: { ...doc, status: "submitted" as const, submittedAt: now, approvals: doc.approvals ?? [] },
    };
    saveProject(updated);
    syncFn(updated);

    const settings = getSettings();
    sendProjectDocNotification(updated, config, "submitted", config.author, body.comment, settings.teamsWebhookUrl).catch(() => {});
    return NextResponse.json(updated);
  }

  if (body.action === "approve" && body.role && body.approvalAction) {
    const doc = project[docKey];
    if (!doc) return NextResponse.json({ error: "Document not found" }, { status: 400 });

    const actorName = body.actorName ?? project.actors[body.role]?.name;
    const newApproval: ProjectDocApproval = {
      id: uuidv4(),
      role: body.role,
      actorName,
      action: body.approvalAction,
      comment: body.comment,
      timestamp: now,
    };

    const approvals = [
      ...(doc.approvals ?? []).filter((a) => a.role !== body.role),
      newApproval,
    ];

    const allApproved = config.approvers.every((r) =>
      approvals.some((a) => a.role === r && a.action === "approved")
    );

    const status = body.approvalAction === "changes_requested"
      ? "changes_requested" as const
      : allApproved ? "approved" as const : "submitted" as const;

    const updated = {
      ...project,
      updatedAt: now,
      [docKey]: { ...doc, status, approvals },
    };
    saveProject(updated);
    syncFn(updated);

    const settings = getSettings();
    sendProjectDocNotification(updated, config, body.approvalAction, body.role, body.comment, settings.teamsWebhookUrl).catch(() => {});
    return NextResponse.json(updated);
  }

  // Generate with Claude
  const settings = getSettings();
  if (!settings.anthropicApiKey) {
    return NextResponse.json({ error: "Anthropic API key not configured" }, { status: 400 });
  }

  const text = await generateFn(project, settings.anthropicApiKey);
  const existing = project[docKey];
  const updated = {
    ...project,
    updatedAt: now,
    [docKey]: {
      content: text,
      createdAt: existing?.createdAt ?? now,
      createdBy: existing?.createdBy ?? body.role,
      updatedAt: now,
      generatedAt: now,
      generatedBy: body.role,
      status: "draft" as const,
      approvals: existing?.approvals ?? [],
    },
  };
  saveProject(updated);
  syncFn(updated);
  return NextResponse.json(updated);
}
