import { NextResponse } from "next/server";
import { syncConstitutionToRepo } from "@/lib/repo";
import { handleProjectDoc } from "@/lib/projectDocHandler";
import { PROJECT_DOC_CONFIG, Project } from "@/lib/types";
import { getSettings } from "@/lib/storage";
import Anthropic from "@anthropic-ai/sdk";

type Ctx = { params: Promise<{ id: string }> };

async function generateConstitution(project: Project, apiKey: string): Promise<string> {
  const client = new Anthropic({ apiKey });
  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 3000,
    system: "You are a senior engineering lead helping to establish project governance using Spec-Driven Development (SDD). Output structured markdown.",
    messages: [{
      role: "user",
      content: `Generate a project constitution for the following project.

Project: **${project.name}**
Description: ${project.description}
Tech Stack: ${project.techStack ?? "Not specified"}

The constitution should cover:

## Project Purpose
Why does this project exist? What problem does it solve?

## Core Principles
5–7 non-negotiable engineering and product principles for this project.

## Technology Constraints
Approved technologies, forbidden patterns, language/framework requirements.

## Architecture Boundaries
What must never cross system boundaries, mandatory patterns.

## Quality Gates
Minimum standards that every work item must meet before shipping.

## Definition of Done
Project-wide DoD checklist that applies to all work items.

## Roles & Responsibilities
Who owns what in this project context.

Be specific and opinionated. Vague principles are useless.`,
    }],
  });
  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text in response");
  return block.text;
}

export async function POST(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const body = await req.json();
    return handleProjectDoc(id, "constitution", PROJECT_DOC_CONFIG.constitution, body, syncConstitutionToRepo, generateConstitution);
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unexpected error" }, { status: 500 });
  }
}
