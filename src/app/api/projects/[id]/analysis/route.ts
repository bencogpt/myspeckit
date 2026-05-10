import { NextResponse } from "next/server";
import { syncAnalysisToRepo } from "@/lib/repo";
import { generateProjectAnalysis } from "@/lib/claude";
import { handleProjectDoc } from "@/lib/projectDocHandler";
import { PROJECT_DOC_CONFIG } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json();
    return handleProjectDoc(id, "analysis", PROJECT_DOC_CONFIG.analysis, body, syncAnalysisToRepo, generateProjectAnalysis);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 500 });
  }
}
