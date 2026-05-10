import { NextResponse } from "next/server";
import { getProject, saveProject, deleteProject, listWorkItems } from "@/lib/storage";
import { syncConstitutionToRepo, syncPrdToRepo } from "@/lib/repo";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const items = listWorkItems(id);
  return NextResponse.json({ project, items });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  const updated = { ...project, ...body, id, updatedAt: new Date().toISOString() };
  saveProject(updated);
  // When repoPath is being set, immediately sync existing project documents
  if (body.repoPath && body.repoPath !== project.repoPath) {
    syncConstitutionToRepo(updated);
    syncPrdToRepo(updated);
  }
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  deleteProject(id);
  return NextResponse.json({ ok: true });
}
