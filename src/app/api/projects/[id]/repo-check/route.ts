import { NextResponse } from "next/server";
import { getProject } from "@/lib/storage";
import { isValidRepo } from "@/lib/repo";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const project = getProject(id);
  if (!project?.repoPath) return NextResponse.json({ error: "No repo path" }, { status: 400 });
  const valid = isValidRepo(project.repoPath);
  return valid
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Not a git repository" }, { status: 422 });
}
