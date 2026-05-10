import { NextResponse } from "next/server";
import { getProject } from "@/lib/storage";
import fs from "fs";
import path from "path";

type TreeNode = { name: string; type: "file" | "dir"; children?: TreeNode[] };

function readTree(dir: string): TreeNode[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    })
    .map((entry) => {
      if (entry.isDirectory()) {
        return { name: entry.name, type: "dir" as const, children: readTree(path.join(dir, entry.name)) };
      }
      return { name: entry.name, type: "file" as const };
    });
}

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const project = getProject(id);
    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (!project.repoPath) return NextResponse.json({ tree: null, repoPath: null });
    const specifyDir = path.join(project.repoPath, ".specify");
    const tree = readTree(specifyDir);
    return NextResponse.json({ tree, repoPath: project.repoPath });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Error" }, { status: 500 });
  }
}
