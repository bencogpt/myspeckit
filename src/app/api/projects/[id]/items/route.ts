import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { listWorkItems, saveWorkItem, getProject } from "@/lib/storage";
import { WorkItem, WorkItemType } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  return NextResponse.json(listWorkItems(id));
}

export async function POST(req: Request, { params }: Ctx) {
  const { id: projectId } = await params;
  const { name, description, type, priority, actors, createdBy } = await req.json() as {
    name: string;
    description: string;
    type: WorkItemType;
    priority?: string;
    actors?: WorkItem["actors"];
    createdBy?: WorkItem["createdBy"];
  };

  if (!name || !type) return NextResponse.json({ error: "name and type required" }, { status: 400 });

  const project = getProject(projectId);
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const specNumber = listWorkItems(projectId).length + 1;

  const now = new Date().toISOString();
  const item: WorkItem = {
    id: uuidv4(),
    projectId,
    type,
    name,
    description: description ?? "",
    priority: (priority as WorkItem["priority"]) ?? "p2",
    createdAt: now,
    createdBy,
    specNumber,
    updatedAt: now,
    actors: actors ?? project.actors,
    steps: {},
    handoffs: [],
  };

  saveWorkItem(item);
  return NextResponse.json(item, { status: 201 });
}
