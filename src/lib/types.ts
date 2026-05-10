export type ActorRole =
  | "pm"
  | "ux"
  | "ui"
  | "architect"
  | "developer"
  | "qa"
  | "security";

export type WorkItemType = "feature" | "change_request" | "bug" | "spike";

export type StepStatus =
  | "locked"
  | "open"
  | "in_progress"
  | "submitted"
  | "changes_requested"
  | "approved"
  | "skipped";

export type ApprovalAction = "approved" | "changes_requested";

export interface Actor {
  name: string;
  email: string;
  role: ActorRole;
}

export interface Approval {
  id: string;
  role: ActorRole;
  actorName?: string;
  action: ApprovalAction;
  comment?: string;
  timestamp: string;
}

export interface StepState {
  status: StepStatus;
  content: string;
  generatedAt?: string;
  generatedBy?: ActorRole;
  submittedAt?: string;
  submittedBy?: ActorRole;
  updatedAt?: string;
  updatedBy?: ActorRole;
  approvals: Approval[];
  confluencePageId?: string;
  confluenceSyncedAt?: string;
}

export interface HandoffEvent {
  id: string;
  type: "submitted" | "approved" | "changes_requested" | "unlocked";
  stepId: string;
  fromRole: ActorRole;
  fromActorName?: string;
  toRoles: ActorRole[];
  timestamp: string;
  comment?: string;
}

export type ProjectDocStatus = "draft" | "submitted" | "approved" | "changes_requested";

export interface ProjectDocApproval {
  id: string;
  role: ActorRole;
  actorName?: string;
  action: "approved" | "changes_requested";
  comment?: string;
  timestamp: string;
}

export interface ProjectDocument {
  content: string;
  createdAt?: string;
  createdBy?: ActorRole;
  updatedAt: string;
  updatedBy?: ActorRole;
  generatedAt?: string;
  generatedBy?: ActorRole;
  status?: ProjectDocStatus;
  approvals?: ProjectDocApproval[];
  submittedAt?: string;
}

export interface ProjectDocConfig {
  id: string;
  label: string;
  author: ActorRole;
  approvers: ActorRole[];
  specKitCommand?: string;
  repoFilename?: string;
}

export const PROJECT_DOC_CONFIG: Record<string, ProjectDocConfig> = {
  constitution: {
    id: "constitution",
    label: "Project Constitution",
    author: "architect",
    approvers: ["pm"],
  },
  prd: {
    id: "prd",
    label: "Product Requirements",
    author: "pm",
    approvers: [],
    specKitCommand: "speckit.specify",
  },
  analysis: {
    id: "analysis",
    label: "Requirements Analysis",
    author: "architect",
    approvers: ["pm"],
    specKitCommand: "speckit.analyze",
  },
  plan: {
    id: "plan",
    label: "Technical Plan",
    author: "architect",
    approvers: ["pm"],
    specKitCommand: "speckit.plan",
  },
  roadmap: {
    id: "roadmap",
    label: "Product Roadmap",
    author: "pm",
    approvers: ["architect"],
  },
};

export interface Project {
  id: string;
  name: string;
  description: string;
  techStack?: string;
  repoPath?: string;
  createdAt: string;
  updatedAt: string;
  actors: Partial<Record<ActorRole, Actor>>;
  prd?: ProjectDocument;
  constitution?: ProjectDocument;
  analysis?: ProjectDocument;
  plan?: ProjectDocument;
  roadmap?: ProjectDocument;
}

export interface WorkItem {
  id: string;
  projectId: string;
  type: WorkItemType;
  name: string;
  description: string;
  priority?: "p0" | "p1" | "p2" | "p3";
  createdAt: string;
  createdBy?: ActorRole;
  specNumber?: number;
  updatedAt: string;
  actors: Partial<Record<ActorRole, Actor>>;
  steps: Record<string, StepState>;
  handoffs: HandoffEvent[];
}

export interface Settings {
  anthropicApiKey: string;
  confluenceBaseUrl: string;
  confluenceEmail: string;
  confluenceApiToken: string;
  confluenceSpaceKey: string;
  teamsWebhookUrl?: string;
  defaultActors: Partial<Record<ActorRole, Actor>>;
}

export const WORK_ITEM_TYPE_CONFIG: Record<
  WorkItemType,
  { label: string; color: string; bg: string; border: string; description: string }
> = {
  feature:        { label: "Feature",        color: "text-blue-700",   bg: "bg-blue-50",   border: "border-blue-200",  description: "New capability — full SDD flow" },
  change_request: { label: "Change Request", color: "text-amber-700",  bg: "bg-amber-50",  border: "border-amber-200", description: "Modification to existing functionality" },
  bug:            { label: "Bug",            color: "text-red-700",    bg: "bg-red-50",    border: "border-red-200",   description: "Defect with root cause and fix spec" },
  spike:          { label: "Spike",          color: "text-violet-700", bg: "bg-violet-50", border: "border-violet-200",description: "Research, analysis, or proof-of-concept" },
};

export const PRIORITY_CONFIG = {
  p0: { label: "P0 · Critical", color: "text-red-700",    bg: "bg-red-100"    },
  p1: { label: "P1 · High",     color: "text-orange-700", bg: "bg-orange-100" },
  p2: { label: "P2 · Normal",   color: "text-blue-700",   bg: "bg-blue-100"   },
  p3: { label: "P3 · Low",      color: "text-slate-600",  bg: "bg-slate-100"  },
};

export const ACTOR_CONFIG: Record<
  ActorRole,
  { label: string; color: string; bg: string; border: string; short: string }
> = {
  pm:        { label: "Product Manager", short: "PM",   color: "text-violet-700", bg: "bg-violet-50",  border: "border-violet-200" },
  ux:        { label: "UX Designer",     short: "UX",   color: "text-pink-700",   bg: "bg-pink-50",    border: "border-pink-200"   },
  ui:        { label: "UI Designer",     short: "UI",   color: "text-rose-700",   bg: "bg-rose-50",    border: "border-rose-200"   },
  architect: { label: "Architect",       short: "Arch", color: "text-amber-700",  bg: "bg-amber-50",   border: "border-amber-200"  },
  developer: { label: "Developer",       short: "Dev",  color: "text-blue-700",   bg: "bg-blue-50",    border: "border-blue-200"   },
  qa:        { label: "QA Engineer",     short: "QA",   color: "text-teal-700",   bg: "bg-teal-50",    border: "border-teal-200"   },
  security:  { label: "Security",        short: "Sec",  color: "text-red-700",    bg: "bg-red-50",     border: "border-red-200"    },
};
