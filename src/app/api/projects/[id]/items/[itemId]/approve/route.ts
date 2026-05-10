import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getWorkItem, saveWorkItem, getSettings, getProject } from "@/lib/storage";
import { sendTeamsNotification } from "@/lib/notifications";
import { getStep, getWorkflow } from "@/lib/workflow";
import { ActorRole, Approval, HandoffEvent, StepStatus } from "@/lib/types";
import { commitApprovedStep, syncStepToRepo } from "@/lib/repo";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id, itemId } = await params;
  const { stepId, role, action, comment } = await req.json() as {
    stepId: string;
    role: ActorRole;
    action: "approved" | "changes_requested";
    comment?: string;
  };

  const item = getWorkItem(id, itemId);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const def = getStep(item.type, stepId);
  if (!def) return NextResponse.json({ error: "Step not found" }, { status: 404 });

  const step = item.steps[stepId];
  if (step?.status !== "submitted") return NextResponse.json({ error: "Not awaiting approval" }, { status: 400 });

  const actorName = item.actors[role]?.name;
  const now = new Date().toISOString();
  const newApproval: Approval = { id: uuidv4(), role, actorName, action, comment, timestamp: now };
  const updatedApprovals = [...(step.approvals ?? []).filter((a) => a.role !== role), newApproval];

  const allApproved = def.approvers.every((r) => updatedApprovals.some((a) => a.role === r && a.action === "approved"));
  const anyRejected = updatedApprovals.some((a) => a.action === "changes_requested");

  const newStatus: StepStatus = allApproved ? "approved" : anyRejected ? "changes_requested" : "submitted";

  // Find next unlockable step
  const workflow = getWorkflow(item.type);
  const nextDef = allApproved
    ? workflow.find((s) => {
        if (s.id === stepId || item.steps[s.id]?.status === "approved") return false;
        return s.dependsOn.every((dep) => dep === stepId || item.steps[dep]?.status === "approved");
      })
    : undefined;

  const handoffs: HandoffEvent[] = [
    ...item.handoffs,
    {
      id: uuidv4(),
      type: action,
      stepId,
      fromRole: role,
      fromActorName: actorName,
      toRoles: action === "changes_requested" ? [def.author] : def.approvers,
      timestamp: now,
      comment,
    },
  ];

  if (allApproved && nextDef) {
    handoffs.push({
      id: uuidv4(),
      type: "unlocked",
      stepId: nextDef.id,
      fromRole: role,
      fromActorName: actorName,
      toRoles: [nextDef.author],
      timestamp: now,
    });
  }

  const updated = {
    ...item,
    updatedAt: now,
    steps: { ...item.steps, [stepId]: { ...step, status: newStatus, approvals: updatedApprovals } },
    handoffs,
  };

  saveWorkItem(updated);
  const settings = getSettings();
  sendTeamsNotification(updated, handoffs[handoffs.length - 1], settings.teamsWebhookUrl).catch(() => {});
  if (allApproved) {
    const project = getProject(id);
    if (project) {
      syncStepToRepo(updated, project, stepId);
      commitApprovedStep(updated, project, stepId);
    }
  }
  return NextResponse.json(updated);
}
