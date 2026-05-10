import { NextResponse } from "next/server";
import { getWorkItem, saveWorkItem, deleteWorkItem, getProject } from "@/lib/storage";
import { syncAllStepsToRepo } from "@/lib/repo";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id, itemId } = await params;
  const item = getWorkItem(id, itemId);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(item);
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id, itemId } = await params;
  const item = getWorkItem(id, itemId);
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  const updated = { ...item, ...body, id: itemId, projectId: id, updatedAt: new Date().toISOString() };
  saveWorkItem(updated);
  const project = getProject(id);
  if (project) syncAllStepsToRepo(updated, project);
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id, itemId } = await params;
  deleteWorkItem(id, itemId);
  return NextResponse.json({ ok: true });
}
