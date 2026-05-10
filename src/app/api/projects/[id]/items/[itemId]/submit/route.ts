import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getWorkItem, saveWorkItem, getSettings, getProject } from "@/lib/storage";
import { sendTeamsNotification } from "@/lib/notifications";
import { getStep } from "@/lib/workflow";
import { HandoffEvent } from "@/lib/types";
import { syncStepToRepo } from "@/lib/repo";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id, itemId } = await params;
  const { stepId, comment, role } = await req.json() as { stepId: string; comment?: string; role?: string };

  const item = getWorkItem(id, itemId);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const def = getStep(item.type, stepId);
  if (!def) return NextResponse.json({ error: "Step not found" }, { status: 404 });

  const step = item.steps[stepId];
  if (!step?.content) return NextResponse.json({ error: "No content to submit" }, { status: 400 });

  const now = new Date().toISOString();
  const submitterRole = (role as HandoffEvent["fromRole"]) ?? def.author;
  const actorName = item.actors[submitterRole]?.name;

  const handoff: HandoffEvent = {
    id: uuidv4(),
    type: "submitted",
    stepId,
    fromRole: submitterRole,
    fromActorName: actorName,
    toRoles: def.approvers,
    timestamp: now,
    comment,
  };

  const updated = {
    ...item,
    updatedAt: now,
    steps: {
      ...item.steps,
      [stepId]: {
        ...step,
        status: "submitted" as const,
        submittedAt: now,
        submittedBy: submitterRole,
        approvals: step.approvals ?? [],
      },
    },
    handoffs: [...item.handoffs, handoff],
  };

  saveWorkItem(updated);
  const project = getProject(id);
  if (project) syncStepToRepo(updated, project, stepId);
  const settings = getSettings();
  sendTeamsNotification(updated, handoff, settings.teamsWebhookUrl).catch(() => {});
  return NextResponse.json(updated);
}
