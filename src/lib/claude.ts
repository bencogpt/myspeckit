import Anthropic from "@anthropic-ai/sdk";
import { WorkItem, Project } from "./types";

function client(apiKey: string) { return new Anthropic({ apiKey }); }

type PromptFn = (item: WorkItem) => string;

function buildProjectContext(project: Project): string {
  const lines = [
    `## Project Context`,
    `**Project:** ${project.name}`,
  ];
  if (project.description) lines.push(`**Description:** ${project.description}`);
  if (project.techStack)   lines.push(`**Tech Stack:** ${project.techStack}`);
  if (project.prd?.content) {
    lines.push(`\n## Project PRD\n\n${project.prd.content}`);
  }
  if (project.constitution?.content) {
    lines.push(`\n## Project Constitution\n\n${project.constitution.content}`);
  }
  lines.push("\n---\n\nApply the project context, PRD, and constitution constraints to all output below.");
  return lines.join("\n");
}

// ─── Shared spec-kit system prompt ───────────────────────────────────────────
const SPECKIT_SYSTEM =
  "You are an expert practitioner of Spec-Driven Development (SDD) following the GitHub Spec Kit methodology. " +
  "Output clear, structured markdown. Every sentence must carry information. No filler. " +
  "Focus on WHAT and WHY, not HOW. Avoid implementation details unless the step explicitly requires them.";

// ─── spec-kit: specify.md ─────────────────────────────────────────────────────
// Aligned with: github/spec-kit/templates/commands/specify.md
function specifyPrompt(featureName: string, description: string): string {
  return `
## Feature Description

${featureName}: ${description || "(no description provided)"}

## Your Task

Create a complete feature specification following the Spec Kit \`speckit.specify\` methodology.

Focus on **WHAT** users need and **WHY** — not HOW to implement.
Written for business stakeholders, not developers.

Follow this execution flow:
1. Parse the feature description above
2. Extract key concepts: actors, actions, data, constraints
3. Make informed guesses for unspecified details — document assumptions
4. Maximum 3 [NEEDS CLARIFICATION] markers, only for decisions that significantly impact scope

### Section Requirements

**Overview**
- Context and problem being solved
- Why this feature matters now

**Functional Requirements**
- FR-001, FR-002… — specific, testable, unambiguous
- Each requirement must be testable
- No implementation details (no languages, frameworks, APIs)

**User Stories**
- "As a [persona], I want [action] so that [benefit]."
- Cover primary flows, error paths, edge cases
- Assign priorities P1/P2/P3

**User Scenarios & Acceptance Criteria**
- Given/When/Then per user story
- Every scenario must be verifiable

**Success Criteria**
Measurable, technology-agnostic outcomes:
- ✅ GOOD: "Users can complete checkout in under 3 minutes"
- ❌ BAD: "API response time under 200ms" (implementation detail)

Include quantitative metrics (time, count, rate) and qualitative measures.

**Assumptions**
Reasonable defaults made where user input was unspecified.

**Out of Scope**
Explicit boundaries — what this feature does NOT cover.

**Open Questions**
If any [NEEDS CLARIFICATION] items remain, list them here with owner.

### Quality Checklist (self-validate before finishing)
- [ ] No implementation details (languages, frameworks, APIs)
- [ ] Focused on user value and business needs
- [ ] All requirements are testable and unambiguous
- [ ] Success criteria are measurable and technology-agnostic
- [ ] All mandatory sections completed
- [ ] Maximum 3 [NEEDS CLARIFICATION] markers
`;
}

// ─── spec-kit: analyze.md ─────────────────────────────────────────────────────
// Aligned with: github/spec-kit/templates/commands/analyze.md
function analyzePrompt(itemName: string, type: string, artifactsContext: string): string {
  return `
## Analysis Subject

${type}: **${itemName}**

## Available Artifacts

${artifactsContext}

## Your Task

Perform a structured cross-artifact consistency and quality analysis following the Spec Kit \`speckit.analyze\` methodology.

**STRICTLY READ-ONLY**: Output a structured analysis report. Do not modify any artifacts.

### Execution Steps

#### 1. Build Semantic Models
- Requirements inventory: for each Functional Requirement (FR-###) and Success Criterion (SC-###)
- User story/action inventory: discrete user actions with acceptance criteria
- Coverage mapping: map each artifact element to requirements

#### 2. Detection Passes

**A. Completeness Check**
- Which functional areas have gaps?
- What is undefined or assumed?
- Requirements with zero coverage

**B. Ambiguity Report**
- Vague adjectives lacking measurable criteria (fast, scalable, secure, intuitive, robust)
- Unresolved placeholders (TODO, ???)
- Suggest precise rewrites

**C. Conflict Detection**
- Requirements that contradict each other
- Impossible constraints

**D. Testability Assessment**
- For each FR: can it be tested automatically? If not, why?
- Acceptance criteria that are not verifiable

**E. Coverage Gaps**
- Requirements with no associated implementation path
- Orphaned tasks/steps with no mapped requirement

**F. Consistency**
- Terminology drift (same concept named differently)
- Conflicting architectural assumptions

#### 3. Severity Assignment

- **CRITICAL**: Missing core artifact, blocking functionality, zero coverage on key requirement
- **HIGH**: Conflicting requirements, ambiguous security/performance attribute, untestable AC
- **MEDIUM**: Terminology drift, underspecified edge case
- **LOW**: Style/wording improvements, minor redundancy

### Output Format

## Specification Analysis Report

| ID | Category | Severity | Location | Summary | Recommendation |
|----|----------|----------|----------|---------|----------------|

**Coverage Summary:**

| Requirement | Coverage | Notes |
|-------------|----------|-------|

**Metrics:**
- Total Requirements found:
- Ambiguity Count:
- Conflict Count:
- Critical Issues:
- Quality Score: Completeness X/5, Clarity X/5, Testability X/5

### Next Actions
- If CRITICAL issues: recommend resolving before proceeding
- If LOW/MEDIUM only: user may proceed with improvement suggestions
`;
}

// ─── spec-kit: plan.md ────────────────────────────────────────────────────────
// Aligned with: github/spec-kit/templates/commands/plan.md
function planPrompt(itemName: string, type: string, artifactsContext: string): string {
  return `
## Feature to Plan

${type}: **${itemName}**

## Available Artifacts

${artifactsContext}

## Your Task

Create a comprehensive technical implementation plan following the Spec Kit \`speckit.plan\` methodology.

### Phase 0: Research & Decisions

For each NEEDS CLARIFICATION or technical unknown in the artifacts above:
- Decision: what was chosen
- Rationale: why chosen
- Alternatives considered: what else was evaluated

### Phase 1: Technical Architecture

**Technical Context**
- Tech stack and key dependencies
- Project structure overview
- Integration points with external systems

**Constitution Check** (flag any constitution/principle violations)

**Data Model** (data-model)
- Entity name, fields, relationships
- Validation rules
- State transitions if applicable

**Interface Contracts** (contracts/)
Identify what interfaces this feature exposes:
- Public APIs for services (endpoints, methods, request/response schemas)
- UI contracts (component props, state shape)
- Event/message schemas if async

**Architecture Decision Records (ADRs)**
For each significant technical decision:
- Context
- Decision
- Consequences
- Alternatives rejected

### Phase 2: Design Details

**Component Design**
Frontend, backend, services — purpose, interface, responsibilities per component.

**Security Considerations**
Auth/authz, input validation, data protection, audit logging.

**Performance & Scalability**
Load expectations, caching strategy, async patterns, indexing needs.

**Migration Strategy**
Schema migrations, backward compatibility, feature flags.

**Monitoring & Observability**
Key metrics, log events, alerting thresholds.

### Key Rules
- Flag every NEEDS CLARIFICATION as an ERROR until resolved
- Use absolute paths for filesystem references, project-relative in docs
- Mark unknowns explicitly rather than silently assuming
`;
}

// ─── spec-kit: tasks.md ───────────────────────────────────────────────────────
// Aligned with: github/spec-kit/templates/commands/tasks.md
function tasksPrompt(itemName: string, artifactsContext: string): string {
  return `
## Feature to Break Down

**${itemName}**

## Available Artifacts

${artifactsContext}

## Your Task

Generate a complete, actionable, dependency-ordered task breakdown following the Spec Kit \`speckit.tasks\` methodology.

Tasks must be immediately executable — each task specific enough that a developer can complete it without additional context.

### CRITICAL: Task Format

Every task MUST strictly follow this checklist format:

\`\`\`
- [ ] [TaskID] [P?] [Story?] Description with file path
\`\`\`

**Format Components:**
1. **Checkbox**: ALWAYS start with \`- [ ]\`
2. **Task ID**: Sequential (T001, T002, T003...) in execution order
3. **[P] marker**: Include ONLY if task is parallelizable (different files, no unresolved dependencies)
4. **[Story] label**: REQUIRED for user story phase tasks — [US1], [US2], etc.
5. **Description**: Clear action with exact file path

**Examples:**
- ✅ \`- [ ] T001 Create project structure per implementation plan\`
- ✅ \`- [ ] T005 [P] Implement authentication middleware in src/middleware/auth.ts\`
- ✅ \`- [ ] T012 [P] [US1] Create Payment model in src/models/payment.ts\`
- ❌ \`- [ ] Create Payment model\` (missing ID and Story label)
- ❌ \`T001 [US1] Create model\` (missing checkbox)

### Phase Structure

**Phase 1: Setup**
Project initialization, configuration, shared infrastructure.
NO story label on these tasks.

**Phase 2: Foundational**
Blocking prerequisites that all user stories depend on.
NO story label.

**Phase 3+: User Stories** (one phase per story, in P1→P2→P3 priority order)
- Each phase = one complete, independently testable increment
- MUST include [USN] label
- Within each story: Models → Services → Controllers/Routes → UI → Integration

**Final Phase: Polish & Cross-Cutting**
Error handling, logging, observability, documentation.
NO story label.

### Additional Sections

**Dependency Graph**
Show which user stories depend on others completing first.

**Parallel Execution Opportunities**
List task clusters that can run simultaneously.

**MVP Scope**
Identify the minimum phase set for a working increment.

**Summary**
- Total task count:
- Tasks per user story:
- Parallel opportunities identified:
`;
}

// ─── Feature prompts ──────────────────────────────────────────────────────────
const FEATURE: Record<string, PromptFn> = {
  prd: (item) => specifyPrompt(item.name, item.description ?? ""),

  analysis: (item) => analyzePrompt(item.name, "Feature", `
**PRD (spec.md):**
${item.steps["prd"]?.content ?? "(PRD not yet written — run speckit.specify first)"}
`),

  ux_spec: (item) => `
You are a senior UX Designer using Spec-Driven Development.

Feature: **${item.name}**
PRD:
${item.steps["prd"]?.content ?? "(not written)"}

Generate a UX Specification:

### Design Principles
3–4 guiding principles for this feature's experience.

### User Flows
Number each step. Cover happy path, error path, edge cases.

### Information Architecture
Navigation, content hierarchy, screen relationships.

### Screen Inventory
For each screen: name, purpose, entry/exit points.

### Interaction Patterns
Loading, empty, error, success states. Transitions.

### Wireframe Descriptions
For each primary screen: header, content, actions, feedback.

### Accessibility Requirements
Keyboard navigation, ARIA, contrast, focus management.

### Responsive Behaviour
Breakpoint strategy, content priority.
`,

  ui_design: (item) => `
You are a senior UI Designer using Spec-Driven Development.

Feature: **${item.name}**
UX Spec:
${item.steps["ux_spec"]?.content ?? "(not written)"}

Generate a UI Design Specification:

### Design System Alignment
Existing tokens/components to use. What needs to be new.

### Component Inventory
For each component: variants, props, states, accessibility.

### Screen Specs
Layout grid, spacing, token usage, interactive states per screen.

### Motion & Animation
What animates, duration, easing.

### Design Handoff Notes
Things not obvious from visual inspection.
`,

  research: (item) => `
You are an Architect using Spec-Driven Development, executing speckit.plan Phase 0.

Feature: **${item.name}**

**Feature Spec (spec.md):**
${item.steps["prd"]?.content ?? "(not written)"}

**Requirements Analysis (analysis.md):**
${item.steps["analysis"]?.content ?? "(not written)"}

Generate research.md — resolve all technical unknowns and document every architectural decision before design begins.

## Technical Context
Summarise what is already decided (tech stack, hosting, existing services this feature integrates with).

## Research & Decisions

For each unknown or significant decision, document:

### [Decision Topic]
- **Decision**: What was chosen
- **Rationale**: Why — be concise and direct
- **Alternatives Considered**: What else was evaluated and why rejected

Cover all relevant areas, including:
- Architecture patterns (event-driven vs request-response, sync vs async, monolith vs service)
- Data storage (DB type, caching approach, schema strategy)
- Authentication / authorisation approach
- Key third-party services or APIs (versioning, SLAs, fallback)
- Performance & scalability strategy
- Domain-specific technical risks and mitigations

## Open Questions
List anything still needing clarification from PM or stakeholders before data model and plan can be finalised.
`,

  data_model: (item) => `
You are an Architect using Spec-Driven Development, executing speckit.plan Phase 1.

Feature: **${item.name}**

**Feature Spec (spec.md):**
${item.steps["prd"]?.content ?? "(not written)"}

**Research (research.md):**
${item.steps["research"]?.content ?? "(not written)"}

Generate data-model.md — define all entities, their fields, relationships, and validation rules.

## Entities

For each entity involved in this feature:

### [EntityName]
**Description**: What this entity represents

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| id | UUID | Yes | Primary key | Unique identifier |

**Relationships**:
- [EntityName] has many [OtherEntity] (via [field])
- [EntityName] belongs to [OtherEntity] (via [field])

**State Transitions** (if applicable):
Describe the lifecycle: state1 → state2 on [trigger event]

**Validation Rules**:
List field-level and entity-level constraints.

## Entity Relationship Summary
A concise narrative of how all entities relate.

## Indexes & Query Patterns
Key indexes to create and the query patterns they serve.
`,

  architecture: (item) => planPrompt(item.name, "Feature", `
**PRD (spec.md):**
${item.steps["prd"]?.content ?? "(not written)"}

**Requirements Analysis (analysis.md):**
${item.steps["analysis"]?.content ?? "(not written)"}

**Technical Research (research.md):**
${item.steps["research"]?.content ?? "(not written — proceed with available context)"}

**Data Model (data-model.md):**
${item.steps["data_model"]?.content ?? "(not written — proceed with available context)"}

**UX Specification:**
${item.steps["ux_spec"]?.content ?? "(not written)"}

**UI Design:**
${item.steps["ui_design"]?.content ?? "(not written)"}
`),

  quickstart: (item) => `
You are a Developer using Spec-Driven Development, executing speckit.plan Phase 1.

Feature: **${item.name}**

**Feature Spec (spec.md):**
${item.steps["prd"]?.content ?? "(not written)"}

**Technical Plan (plan.md):**
${item.steps["architecture"]?.content ?? "(not written)"}

**Data Model (data-model.md):**
${item.steps["data_model"]?.content ?? "(not written)"}

Generate quickstart.md — a practical guide for developers integrating or using this feature.

## Overview
One-paragraph summary: what this feature provides, its key entry points, and who uses it.

## Prerequisites
- What must be in place before using this feature
- Required environment variables, config, or running services

## Integration Scenarios

### Scenario 1: [Primary Use Case]
Step-by-step walkthrough of the most common flow, with concrete code or CLI examples.

Expected outcome.

### Scenario 2: [Secondary Use Case]
Walkthrough with examples.

## Key Interfaces
Summary of the main interfaces this feature exposes (endpoints, functions, events, queues, etc.)

## Error Handling
Common failure modes and how callers should handle them.

## Testing the Integration
How to verify the feature works correctly in a dev or staging environment.
`,

  security_review: (item) => `
You are a Security Engineer using Spec-Driven Development.

Feature: **${item.name}**
Architecture:
${item.steps["architecture"]?.content ?? "(not written)"}

Generate a Security Review:

### Threat Model (STRIDE)
For each component: Spoofing, Tampering, Repudiation, Info Disclosure, DoS, Elevation.

### Attack Surface
Entry points, trust boundaries, cross-boundary data flows.

### Authentication & Authorisation
Token handling, session management, privilege risks, RBAC.

### Data Protection
PII classification, encryption at rest/in transit, retention.

### Input Validation & Injection
SQL, XSS, CSRF, SSRF, command injection — risks and mitigations.

### Dependency Risk
Third-party packages with known CVE exposure or supply-chain concerns.

### Compliance
GDPR, SOC2, HIPAA, PCI-DSS — applicable controls.

### Security Requirements
SR-001, SR-002… — testable, implementable requirements for Dev and QA.
`,

  dev_tasks: (item) => tasksPrompt(item.name, `
**Feature Spec (spec.md):**
${item.steps["prd"]?.content ?? "(not written)"}

**Technical Plan (plan.md):**
${item.steps["architecture"]?.content ?? "(not written)"}

**Data Model (data-model.md):**
${item.steps["data_model"]?.content ?? "(not written)"}

**Quickstart Guide (quickstart.md):**
${item.steps["quickstart"]?.content ?? "(not written)"}

**Security Review (security.md):**
${item.steps["security_review"]?.content ?? "(not written)"}
`),

  qa_signoff: (item) => `
You are a QA Engineer using Spec-Driven Development.

Feature: **${item.name}**
PRD:
${item.steps["prd"]?.content ?? "(not written)"}
Dev Tasks:
${item.steps["dev_tasks"]?.content ?? "(not written)"}

Generate a QA Sign-off:

### Test Strategy
Scope, manual vs automated split, environments, entry/exit criteria.

### Test Cases
| TC-ID | AC Ref | Description | Steps | Expected | Priority |
|-------|--------|-------------|-------|----------|----------|

### Regression Risk
Which existing areas are at risk.

### Performance Tests
Load scenarios validating NFRs from the PRD.

### Security Test Cases
Based on SR-NNN requirements from the Security Review.

### Go / No-Go Recommendation
Explicit recommendation + list of blocking issues.
`,
};

// ─── Change Request prompts ───────────────────────────────────────────────────
const CHANGE: Record<string, PromptFn> = {
  change_request: (item) => specifyPrompt(item.name, item.description ?? ""),

  impact_analysis: (item) => analyzePrompt(item.name, "Change Request", `
**Change Request (spec.md):**
${item.steps["change_request"]?.content ?? "(not written)"}
`),

  implementation_spec: (item) => planPrompt(item.name, "Change Request", `
**Change Request:**
${item.steps["change_request"]?.content ?? "(not written)"}

**Impact Analysis:**
${item.steps["impact_analysis"]?.content ?? "(not written)"}
`),

  qa_verification: (item) => `
You are a QA Engineer verifying a change using Spec-Driven Development.

Change: **${item.name}**
Implementation Spec:
${item.steps["implementation_spec"]?.content ?? "(not written)"}

Generate a QA Verification plan:

### Regression Scope
What existing tests must pass.

### New Test Cases
| TC-ID | Description | Steps | Expected Result |
|-------|-------------|-------|-----------------|

### Smoke Tests
Minimum tests before release.

### Go / No-Go Recommendation
Explicit sign-off with any blocking issues.
`,
};

// ─── Bug prompts ──────────────────────────────────────────────────────────────
const BUG: Record<string, PromptFn> = {
  bug_report: (item) => `
You are documenting a bug report using Spec-Driven Development.

Bug: **${item.name}**
${item.description ?? ""}

Generate a structured Bug Report:

### Summary
One-sentence description.

### Severity
P0 Blocker | P1 Critical | P2 Major | P3 Minor — with justification.

### Environment
Version, OS, browser, device, data conditions.

### Steps to Reproduce
Numbered, precise.

### Expected Behaviour

### Actual Behaviour

### Evidence
Logs, screenshots, or traces that support this.

### Frequency
Always | Sometimes | Rarely — conditions that trigger it.

### Business Impact
Who is affected and how severely.
`,

  root_cause: (item) => analyzePrompt(item.name, "Bug", `
**Bug Report:**
${item.steps["bug_report"]?.content ?? "(not written)"}
`),

  fix_spec: (item) => planPrompt(item.name, "Bug Fix", `
**Bug Report:**
${item.steps["bug_report"]?.content ?? "(not written)"}

**Root Cause Analysis:**
${item.steps["root_cause"]?.content ?? "(not written)"}
`),

  qa_verification: CHANGE["qa_verification"],
};

// ─── Spike prompts ────────────────────────────────────────────────────────────
const SPIKE: Record<string, PromptFn> = {
  scope: (item) => specifyPrompt(item.name, item.description ?? ""),

  analysis: (item) => analyzePrompt(item.name, "Spike", `
**Spike Scope:**
${item.steps["scope"]?.content ?? "(not written)"}
`),

  recommendations: (item) => `
You are an Architect writing recommendations from a spike using Spec-Driven Development.

Spike: **${item.name}**
Findings:
${item.steps["analysis"]?.content ?? "(not written)"}

Generate a Recommendations document:

### Decision
What we are doing. Be definitive.

### Rationale
Why this option over the alternatives.

### Architecture Decision Record
If this affects the architecture, write a formal ADR with:
- Context
- Decision
- Consequences
- Alternatives Rejected

### Next Steps
Concrete actions that follow from this decision.

### What We Are NOT Doing
Explicitly state rejected options to prevent re-litigation.
`,
};

// ─── spec-kit: clarify.md ────────────────────────────────────────────────────
// Aligned with: github/spec-kit/templates/commands/clarify.md
function clarifyPrompt(stepLabel: string, existingContent: string, clarification: string): string {
  return `
## Existing Specification — ${stepLabel}

${existingContent}

## Clarification Request

${clarification}

## Your Task

You are applying the Spec Kit \`speckit.clarify\` command.

Update the specification above by incorporating the clarification request:
- Resolve any ambiguities the clarification addresses
- Add, revise, or remove sections directly affected
- Keep all existing content that remains valid and accurate
- Maintain the exact same markdown structure and section headers
- Do not invent new requirements beyond what the clarification implies
- Output the complete updated specification — not just the changed parts

If the clarification introduces a NEEDS CLARIFICATION item, flag it inline with \`[NEEDS CLARIFICATION: <question>]\`.
`;
}

const ALL_PROMPTS: Record<string, Record<string, PromptFn>> = {
  feature:        FEATURE,
  change_request: CHANGE,
  bug:            BUG,
  spike:          SPIKE,
};

// ─── Project-level document generation ───────────────────────────────────────

export async function generateProjectPrd(project: Project, apiKey: string): Promise<string> {
  const constitutionBlock = project.constitution?.content
    ? `## Project Constitution\n\n${project.constitution.content}\n\n---\n\n`
    : "";

  const response = await client(apiKey).messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8096,
    system: [{ type: "text", text: SPECKIT_SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{
      role: "user",
      content: [
        {
          type: "text",
          text: constitutionBlock + `## Project\n\n**Name:** ${project.name}\n**Description:** ${project.description}\n**Tech Stack:** ${project.techStack ?? "Not specified"}`,
          cache_control: { type: "ephemeral" },
        },
        {
          type: "text",
          text: specifyPrompt(project.name, `${project.description}\n\nThis is the top-level product PRD — it defines what the whole platform does, who it's for, and what success looks like. Include: Overview, Target Users & Personas, Core Capabilities, Functional Requirements (FR-###), Non-Functional Requirements, Success Criteria, Assumptions, Out of Scope, Open Questions.`),
        },
      ],
    }],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text in Claude response");
  return block.text;
}

export async function generateProjectAnalysis(project: Project, apiKey: string): Promise<string> {
  const artifacts = [
    project.constitution?.content ? `## Project Constitution\n\n${project.constitution.content}` : "",
    project.prd?.content ? `## Project PRD\n\n${project.prd.content}` : "",
  ].filter(Boolean).join("\n\n---\n\n");

  const response = await client(apiKey).messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8096,
    system: [{ type: "text", text: SPECKIT_SYSTEM + " STRICTLY READ-ONLY: output a structured analysis report. Do not modify any artifacts.", cache_control: { type: "ephemeral" } }],
    messages: [{
      role: "user",
      content: [
        { type: "text", text: artifacts, cache_control: { type: "ephemeral" } },
        { type: "text", text: analyzePrompt(project.name, "Project", artifacts) },
      ],
    }],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text in Claude response");
  return block.text;
}

export async function generateProjectPlan(project: Project, apiKey: string): Promise<string> {
  const artifacts = [
    project.constitution?.content ? `## Project Constitution\n\n${project.constitution.content}` : "",
    project.prd?.content ? `## Project PRD\n\n${project.prd.content}` : "",
    project.analysis?.content ? `## Requirements Analysis\n\n${project.analysis.content}` : "",
  ].filter(Boolean).join("\n\n---\n\n");

  const techLine = project.techStack ? `\n**Tech Stack:** ${project.techStack}` : "";
  const response = await client(apiKey).messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8096,
    system: [{ type: "text", text: SPECKIT_SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{
      role: "user",
      content: [
        { type: "text", text: artifacts, cache_control: { type: "ephemeral" } },
        { type: "text", text: planPrompt(project.name, `Project${techLine}`, artifacts) },
      ],
    }],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text in Claude response");
  return block.text;
}

export async function generateProjectRoadmap(project: Project, apiKey: string): Promise<string> {
  const artifacts = [
    project.constitution?.content ? `## Project Constitution\n\n${project.constitution.content}` : "",
    project.prd?.content ? `## Project PRD\n\n${project.prd.content}` : "",
    project.analysis?.content ? `## Requirements Analysis\n\n${project.analysis.content}` : "",
    project.plan?.content ? `## Technical Plan\n\n${project.plan.content}` : "",
  ].filter(Boolean).join("\n\n---\n\n");

  const response = await client(apiKey).messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8096,
    system: [{ type: "text", text: SPECKIT_SYSTEM, cache_control: { type: "ephemeral" } }],
    messages: [{
      role: "user",
      content: [
        { type: "text", text: artifacts, cache_control: { type: "ephemeral" } },
        {
          type: "text",
          text: `## Project: ${project.name}

## Your Task

Decompose the PRD above into a prioritized product roadmap — a list of independently shippable features and spikes that together deliver the product.

### Rules
- Each feature must map to at least one Functional Requirement from the PRD
- Use **spike** type for research or proof-of-concept items with no direct user value yet
- Priority: **p0** = must-have for launch, **p1** = high value, **p2** = normal, **p3** = nice-to-have
- Names must be short and action-oriented (e.g. "User Authentication", "Real-time Notifications")
- Descriptions: 1–2 sentences on what it does and why it matters
- Order features by priority then logical dependency

### Output structure

## Roadmap Overview
Brief summary of the overall delivery strategy and phases.

## Phase 1 — Foundation (P0)
[P0 features]

## Phase 2 — Core Value (P1)
[P1 features]

## Phase 3 — Growth (P2–P3)
[P2–P3 features]

## Feature Table

| Priority | Type | Feature | Description |
|----------|------|---------|-------------|

## Machine-readable feature list

End your response with this exact block — it will be used to auto-create work items:

\`\`\`json:features
[
  {
    "name": "Feature name",
    "description": "1–2 sentence description",
    "type": "feature",
    "priority": "p1"
  }
]
\`\`\`

Valid values: type = "feature" | "spike", priority = "p0" | "p1" | "p2" | "p3"`,
        },
      ],
    }],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text in Claude response");
  return block.text;
}

export async function generateStepContent(
  item: WorkItem,
  stepId: string,
  apiKey: string,
  project?: Project
): Promise<string> {
  const promptFn = ALL_PROMPTS[item.type]?.[stepId];
  if (!promptFn) throw new Error(`No prompt defined for type=${item.type} step=${stepId}`);

  const userContent: Anthropic.TextBlockParam[] = [];

  if (project) {
    userContent.push({
      type: "text",
      text: buildProjectContext(project),
      cache_control: { type: "ephemeral" },
    });
  }

  userContent.push({ type: "text", text: promptFn(item) });

  const response = await client(apiKey).messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8096,
    system: [
      {
        type: "text",
        text: SPECKIT_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: userContent }],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text in Claude response");
  return block.text;
}

export async function clarifyStepContent(
  item: WorkItem,
  stepId: string,
  clarification: string,
  apiKey: string,
  project?: Project
): Promise<string> {
  const existing = item.steps[stepId]?.content;
  if (!existing) throw new Error("No existing content to clarify — generate the step first");

  const { getStep } = await import("./workflow");
  const def = getStep(item.type, stepId);
  const stepLabel = def?.label ?? stepId;

  const userContent: Anthropic.TextBlockParam[] = [];

  if (project) {
    userContent.push({
      type: "text",
      text: buildProjectContext(project),
      cache_control: { type: "ephemeral" },
    });
  }

  userContent.push({ type: "text", text: clarifyPrompt(stepLabel, existing, clarification) });

  const response = await client(apiKey).messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8096,
    system: [
      {
        type: "text",
        text: SPECKIT_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [{ role: "user", content: userContent }],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No text in Claude response");
  return block.text;
}
