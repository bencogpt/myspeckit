import { NextResponse } from "next/server";
import { syncPlanToRepo } from "@/lib/repo";
import { generateProjectPlan } from "@/lib/claude";
import { handleProjectDoc } from "@/lib/projectDocHandler";
import { PROJECT_DOC_CONFIG } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json();
    return handleProjectDoc(id, "plan", PROJECT_DOC_CONFIG.plan, body, syncPlanToRepo, generateProjectPlan);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 500 });
  }
}
