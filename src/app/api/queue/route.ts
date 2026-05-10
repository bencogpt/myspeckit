import { NextResponse } from "next/server";
import { listProjects, listWorkItems } from "@/lib/storage";
import { WorkItem, Project } from "@/lib/types";

export type QueueItem = WorkItem & { project: Pick<Project, "id" | "name"> };

export async function GET() {
  const projects = listProjects();
  const items: QueueItem[] = projects.flatMap((p) =>
    listWorkItems(p.id).map((item) => ({
      ...item,
      project: { id: p.id, name: p.name },
    }))
  );
  items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  return NextResponse.json(items);
}
