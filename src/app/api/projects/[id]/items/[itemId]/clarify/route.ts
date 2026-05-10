import { NextResponse } from "next/server";
import { getWorkItem, saveWorkItem, getSettings, getProject } from "@/lib/storage";
import { clarifyStepContent } from "@/lib/claude";
import { computeStepStatus } from "@/lib/workflow";
import { syncStepToRepo } from "@/lib/repo";
import { ActorRole } from "@/lib/types";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { id, itemId } = await params;
  const { stepId, clarification, role } = await req.json() as { stepId: string; clarification: string; role?: ActorRole };

  if (!clarification?.trim()) {
    return NextResponse.json({ error: "Clarification text is required" }, { status: 400 });
  }

  const item = getWorkItem(id, itemId);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (computeStepStatus(item, stepId) === "locked") {
    return NextResponse.json({ error: "Step is locked" }, { status: 400 });
  }

  if (!item.steps[stepId]?.content) {
    return NextResponse.json({ error: "Generate the step first before clarifying" }, { status: 400 });
  }

  const settings = getSettings();
  if (!settings.anthropicApiKey) {
    return NextResponse.json({ error: "Anthropic API key not configured. Visit Settings." }, { status: 400 });
  }

  const project = getProject(id);
  const content = await clarifyStepContent(item, stepId, clarification, settings.anthropicApiKey, project ?? undefined);
  const existing = item.steps[stepId];

  const now = new Date().toISOString();
  const updated = {
    ...item,
    updatedAt: now,
    steps: {
      ...item.steps,
      [stepId]: {
        ...existing,
        status: "in_progress" as const,
        content,
        generatedAt: now,
        generatedBy: role ?? existing?.generatedBy,
      },
    },
  };

  saveWorkItem(updated);
  if (project) syncStepToRepo(updated, project, stepId);
  return NextResponse.json(updated);
}
