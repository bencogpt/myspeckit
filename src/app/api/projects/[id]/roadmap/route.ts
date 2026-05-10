import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { getProject, saveProject, getSettings, saveWorkItem, listWorkItems } from "@/lib/storage";
import { syncRoadmapToRepo } from "@/lib/repo";
import { generateProjectRoadmap } from "@/lib/claude";
import { handleProjectDoc } from "@/lib/projectDocHandler";
import { PROJECT_DOC_CONFIG, WorkItem } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json();

    if (body.action === "create-items") {
      const project = getProject(id);
      if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

      const content = project.roadmap?.content;
      if (!content) return NextResponse.json({ error: "No roadmap content" }, { status: 400 });

      const match = content.match(/```json:features\s*([\s\S]*?)```/);
      if (!match) return NextResponse.json({ error: "No machine-readable feature list found — regenerate the roadmap" }, { status: 400 });

      const features: Array<{ name: string; description?: string; type?: string; priority?: string }> = JSON.parse(match[1]);

      const now = new Date().toISOString();
      const existingCount = listWorkItems(id).length;
      const created: Array<{ id: string; name: string }> = [];
      for (const f of features) {
        const item: WorkItem = {
          id: uuidv4(),
          projectId: id,
          type: f.type === "spike" ? "spike" : "feature",
          name: f.name,
          description: f.description ?? "",
          priority: (["p0", "p1", "p2", "p3"].includes(f.priority ?? "") ? f.priority : "p2") as WorkItem["priority"],
          createdAt: now,
          createdBy: "pm",
          specNumber: existingCount + created.length + 1,
          updatedAt: now,
          actors: project.actors,
          steps: {},
          handoffs: [],
        };
        saveWorkItem(item);
        created.push({ id: item.id, name: item.name });
      }

      return NextResponse.json({ created });
    }

    return handleProjectDoc(id, "roadmap", PROJECT_DOC_CONFIG.roadmap, body, syncRoadmapToRepo, generateProjectRoadmap);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 500 });
  }
}
