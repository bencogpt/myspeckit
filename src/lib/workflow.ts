import { ActorRole, WorkItemType, WorkItem, StepStatus } from "./types";

export interface StepDefinition {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  author: ActorRole;
  approvers: ActorRole[];
  dependsOn: string[];
  artifact: string;
  specKitCommand?: string;
  repoFilename?: string;
}

// ─── Feature: full SDD flow ───────────────────────────────────────────────────
const FEATURE_STEPS: StepDefinition[] = [
  {
    id: "prd",
    repoFilename: "spec.md",
    label: "Feature Spec",
    shortLabel: "Spec",
    description: "What this feature does, why, and for whom. User stories, acceptance criteria, scope boundaries.",
    author: "pm",
    approvers: [],
    dependsOn: [],
    artifact: "spec.md",
    specKitCommand: "speckit.specify",
  },
  {
    id: "analysis",
    repoFilename: "analysis.md",
    label: "Requirements Analysis",
    shortLabel: "Analysis",
    description: "speckit.analyze: requirement quality check — completeness, conflicts, ambiguity, testability.",
    author: "architect",
    approvers: ["pm"],
    dependsOn: ["prd"],
    artifact: "analysis.md",
    specKitCommand: "speckit.analyze",
  },
  {
    id: "ux_spec",
    repoFilename: "ux-spec.md",
    label: "UX Specification",
    shortLabel: "UX Spec",
    description: "User flows, information architecture, interaction patterns, accessibility.",
    author: "ux",
    approvers: ["pm"],
    dependsOn: ["prd"],
    artifact: "ux-spec.md",
  },
  {
    id: "ui_design",
    repoFilename: "ui-design.md",
    label: "UI Design Spec",
    shortLabel: "UI Design",
    description: "Screen inventory, component specs, visual language, responsive behaviour.",
    author: "ui",
    approvers: ["ux"],
    dependsOn: ["ux_spec"],
    artifact: "ui-design.md",
  },
  {
    id: "research",
    repoFilename: "research.md",
    label: "Technical Research",
    shortLabel: "Research",
    description: "speckit.plan Phase 0 — resolve unknowns, document technical decisions and trade-offs.",
    author: "architect",
    approvers: ["pm"],
    dependsOn: ["prd", "analysis"],
    artifact: "research.md",
    specKitCommand: "speckit.plan",
  },
  {
    id: "data_model",
    repoFilename: "data-model.md",
    label: "Data Model",
    shortLabel: "Data Model",
    description: "speckit.plan Phase 1 — entities, fields, relationships, validation rules, state transitions.",
    author: "architect",
    approvers: ["pm"],
    dependsOn: ["research"],
    artifact: "data-model.md",
    specKitCommand: "speckit.plan",
  },
  {
    id: "architecture",
    repoFilename: "plan.md",
    label: "Technical Plan",
    shortLabel: "Plan",
    description: "speckit.plan Phase 1 — system design, API contracts, ADRs, integration points.",
    author: "architect",
    approvers: ["security", "pm"],
    dependsOn: ["prd", "analysis", "ui_design"],
    artifact: "plan.md",
    specKitCommand: "speckit.plan",
  },
  {
    id: "quickstart",
    repoFilename: "quickstart.md",
    label: "Quickstart Guide",
    shortLabel: "Quickstart",
    description: "speckit.plan Phase 1 — integration scenarios, key workflows, how to use the feature.",
    author: "developer",
    approvers: ["pm"],
    dependsOn: ["architecture"],
    artifact: "quickstart.md",
    specKitCommand: "speckit.plan",
  },
  {
    id: "security_review",
    repoFilename: "security.md",
    label: "Security Review",
    shortLabel: "Security",
    description: "Threat model, attack surface, security requirements, compliance checks.",
    author: "security",
    approvers: ["architect"],
    dependsOn: ["architecture"],
    artifact: "security.md",
  },
  {
    id: "dev_tasks",
    repoFilename: "tasks.md",
    label: "Development Tasks",
    shortLabel: "Dev Tasks",
    description: "speckit.tasks — sprint-ready stories, technical tasks, estimates, dependency ordering.",
    author: "developer",
    approvers: ["architect", "qa"],
    dependsOn: ["architecture", "security_review"],
    artifact: "tasks.md",
    specKitCommand: "speckit.tasks",
  },
  {
    id: "qa_signoff",
    repoFilename: "qa.md",
    label: "QA Sign-off",
    shortLabel: "QA",
    description: "Test plan, test cases mapped to ACs, coverage report, go/no-go recommendation.",
    author: "qa",
    approvers: ["pm"],
    dependsOn: ["dev_tasks"],
    artifact: "qa.md",
  },
];

// ─── Change Request ───────────────────────────────────────────────────────────
const CHANGE_STEPS: StepDefinition[] = [
  {
    id: "change_request",
    repoFilename: "spec.md",
    label: "Change Request",
    shortLabel: "CR",
    description: "What is changing, why, what existing behaviour is affected.",
    author: "pm",
    approvers: ["architect"],
    dependsOn: [],
    artifact: "spec.md",
    specKitCommand: "speckit.specify",
  },
  {
    id: "impact_analysis",
    repoFilename: "analysis.md",
    label: "Impact Analysis",
    shortLabel: "Impact",
    description: "Technical blast radius: components affected, migration risk, effort estimate.",
    author: "architect",
    approvers: ["pm", "security"],
    dependsOn: ["change_request"],
    artifact: "analysis.md",
    specKitCommand: "speckit.analyze",
  },
  {
    id: "implementation_spec",
    repoFilename: "plan.md",
    label: "Implementation Spec",
    shortLabel: "Impl Spec",
    description: "Detailed technical changes: APIs, data model diffs, migration scripts.",
    author: "developer",
    approvers: ["architect"],
    dependsOn: ["impact_analysis"],
    artifact: "plan.md",
    specKitCommand: "speckit.plan",
  },
  {
    id: "qa_verification",
    repoFilename: "qa.md",
    label: "QA Verification",
    shortLabel: "QA",
    description: "Regression scope, test cases for changed behaviour, sign-off.",
    author: "qa",
    approvers: ["pm"],
    dependsOn: ["implementation_spec"],
    artifact: "qa.md",
  },
];

// ─── Bug ──────────────────────────────────────────────────────────────────────
const BUG_STEPS: StepDefinition[] = [
  {
    id: "bug_report",
    repoFilename: "spec.md",
    label: "Bug Report",
    shortLabel: "Report",
    description: "Reproduce steps, expected vs actual behaviour, environment, severity.",
    author: "qa",
    approvers: ["architect", "developer"],
    dependsOn: [],
    artifact: "spec.md",
  },
  {
    id: "root_cause",
    repoFilename: "analysis.md",
    label: "Root Cause Analysis",
    shortLabel: "RCA",
    description: "Why the bug exists: code path, data condition, integration failure.",
    author: "developer",
    approvers: ["architect"],
    dependsOn: ["bug_report"],
    artifact: "analysis.md",
    specKitCommand: "speckit.analyze",
  },
  {
    id: "fix_spec",
    repoFilename: "plan.md",
    label: "Fix Specification",
    shortLabel: "Fix Spec",
    description: "How to fix it: code changes, migration, config. Side effects and regression risk.",
    author: "developer",
    approvers: ["architect", "security"],
    dependsOn: ["root_cause"],
    artifact: "plan.md",
    specKitCommand: "speckit.plan",
  },
  {
    id: "qa_verification",
    repoFilename: "qa.md",
    label: "QA Verification",
    shortLabel: "QA",
    description: "Verify the fix, regression suite, sign-off.",
    author: "qa",
    approvers: ["pm"],
    dependsOn: ["fix_spec"],
    artifact: "qa.md",
  },
];

// ─── Spike / Analysis ─────────────────────────────────────────────────────────
const SPIKE_STEPS: StepDefinition[] = [
  {
    id: "scope",
    repoFilename: "spec.md",
    label: "Spike Scope",
    shortLabel: "Scope",
    description: "What question to answer, time-box, success criteria.",
    author: "pm",
    approvers: ["architect"],
    dependsOn: [],
    artifact: "spec.md",
    specKitCommand: "speckit.specify",
  },
  {
    id: "analysis",
    repoFilename: "research.md",
    label: "Analysis & Findings",
    shortLabel: "Findings",
    description: "Research findings, prototypes, benchmarks, trade-off comparison.",
    author: "architect",
    approvers: ["pm"],
    dependsOn: ["scope"],
    artifact: "research.md",
    specKitCommand: "speckit.analyze",
  },
  {
    id: "recommendations",
    repoFilename: "plan.md",
    label: "Recommendations",
    shortLabel: "Recs",
    description: "Decision and rationale, next steps, ADR if a choice was made.",
    author: "architect",
    approvers: ["pm"],
    dependsOn: ["analysis"],
    artifact: "plan.md",
  },
];

export const WORKFLOWS: Record<WorkItemType, StepDefinition[]> = {
  feature:        FEATURE_STEPS,
  change_request: CHANGE_STEPS,
  bug:            BUG_STEPS,
  spike:          SPIKE_STEPS,
};

export function getWorkflow(type: WorkItemType): StepDefinition[] {
  return WORKFLOWS[type];
}

export function getStep(type: WorkItemType, stepId: string): StepDefinition | undefined {
  return WORKFLOWS[type].find((s) => s.id === stepId);
}

export function computeStepStatus(item: WorkItem, stepId: string): StepStatus {
  const saved = item.steps[stepId];
  if (saved?.status && saved.status !== "locked") return saved.status;

  const workflow = getWorkflow(item.type);
  const def = workflow.find((s) => s.id === stepId);
  if (!def) return "locked";

  const depsApproved = def.dependsOn.every(
    (dep) => item.steps[dep]?.status === "approved"
  );
  return depsApproved ? "open" : "locked";
}

export function getActorQueue(
  item: WorkItem,
  role: ActorRole
): Array<{ stepId: string; action: "author" | "approve" }> {
  const queue: Array<{ stepId: string; action: "author" | "approve" }> = [];
  const workflow = getWorkflow(item.type);

  for (const def of workflow) {
    const status = computeStepStatus(item, def.id);

    if (def.author === role && ["open", "in_progress", "changes_requested"].includes(status)) {
      queue.push({ stepId: def.id, action: "author" });
    }

    if (def.approvers.includes(role) && status === "submitted") {
      const alreadyActed = item.steps[def.id]?.approvals?.some((a) => a.role === role);
      if (!alreadyActed) queue.push({ stepId: def.id, action: "approve" });
    }
  }
  return queue;
}

export function canRoleActOnStep(item: WorkItem, stepId: string, role: ActorRole): boolean {
  const def = getStep(item.type, stepId);
  if (!def) return false;
  const status = computeStepStatus(item, stepId);

  if (def.author === role) return ["open", "in_progress", "changes_requested"].includes(status);
  if (def.approvers.includes(role) && status === "submitted") {
    return !item.steps[stepId]?.approvals?.some((a) => a.role === role);
  }
  return false;
}

export function isStepFullyApproved(item: WorkItem, stepId: string): boolean {
  const def = getStep(item.type, stepId);
  if (!def) return false;
  return def.approvers.every((role) =>
    item.steps[stepId]?.approvals?.some((a) => a.role === role && a.action === "approved")
  );
}

export function getPendingApprovers(item: WorkItem, stepId: string): ActorRole[] {
  const def = getStep(item.type, stepId);
  if (!def) return [];
  return def.approvers.filter(
    (role) => !item.steps[stepId]?.approvals?.some((a) => a.role === role && a.action === "approved")
  );
}
