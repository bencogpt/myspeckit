import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { listProjects, saveProject } from "@/lib/storage";
import { Project } from "@/lib/types";

export async function GET() {
  return NextResponse.json(listProjects());
}

export async function POST(req: Request) {
  const { name, description, techStack, actors } = await req.json();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const project: Project = {
    id: uuidv4(),
    name,
    description: description ?? "",
    techStack,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    actors: actors ?? {},
  };

  saveProject(project);
  return NextResponse.json(project, { status: 201 });
}
