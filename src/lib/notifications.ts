import { WorkItem, HandoffEvent, ACTOR_CONFIG, Project, ProjectDocConfig } from "./types";
import { getStep } from "./workflow";

export async function sendTeamsNotification(
  item: WorkItem,
  event: HandoffEvent,
  teamsWebhookUrl?: string
): Promise<void> {
  if (!teamsWebhookUrl) return;

  const stepDef = getStep(item.type, event.stepId);
  const fromConfig = ACTOR_CONFIG[event.fromRole];
  const toLabels = event.toRoles.map((r) => ACTOR_CONFIG[r].label).join(", ");

  const toActorDetails = event.toRoles
    .map((r) => {
      const actor = item.actors[r];
      return actor ? `${actor.name} (${actor.email})` : ACTOR_CONFIG[r].label;
    })
    .join(", ");

  const titleMap: Record<HandoffEvent["type"], string> = {
    submitted:          `${fromConfig.label} submitted ${stepDef?.artifact ?? event.stepId} for review`,
    approved:           `${stepDef?.artifact ?? event.stepId} approved — next step unlocked`,
    changes_requested:  `Changes requested on ${stepDef?.artifact ?? event.stepId}`,
    unlocked:           `${stepDef?.label ?? event.stepId} is now ready to start`,
  };

  const colorMap: Record<HandoffEvent["type"], string> = {
    submitted:         "F59E0B",
    approved:          "10B981",
    changes_requested: "EF4444",
    unlocked:          "3B82F6",
  };

  const facts: Array<{ name: string; value: string }> = [
    { name: "Item",  value: item.name },
    { name: "Step",  value: stepDef?.label ?? event.stepId },
    { name: "From",  value: fromConfig.label },
    { name: "To",    value: toLabels },
  ];

  if (toActorDetails !== toLabels) {
    facts.push({ name: "Assigned To", value: toActorDetails });
  }
  if (event.comment) {
    facts.push({ name: "Comment", value: event.comment });
  }

  const card = {
    "@type": "MessageCard",
    "@context": "http://schema.org/extensions",
    themeColor: colorMap[event.type],
    summary: titleMap[event.type],
    sections: [
      {
        activityTitle: `**${titleMap[event.type]}**`,
        activitySubtitle: item.name,
        facts,
        markdown: true,
      },
    ],
  };

  try {
    await fetch(teamsWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(card),
    });
  } catch {
    // Non-fatal
  }
}

export async function sendProjectDocNotification(
  project: Project,
  config: ProjectDocConfig,
  action: "submitted" | "approved" | "changes_requested",
  fromRole: string,
  comment?: string,
  teamsWebhookUrl?: string,
): Promise<void> {
  if (!teamsWebhookUrl) return;

  const fromLabel = ACTOR_CONFIG[fromRole as keyof typeof ACTOR_CONFIG]?.label ?? fromRole;

  const titleMap = {
    submitted:         `${fromLabel} submitted ${config.label} for review`,
    approved:          `${config.label} approved`,
    changes_requested: `Changes requested on ${config.label}`,
  };

  const colorMap = {
    submitted:         "F59E0B",
    approved:          "10B981",
    changes_requested: "EF4444",
  };

  const toActors = config.approvers.map((r) => {
    const actor = project.actors[r as keyof typeof project.actors];
    return actor ? `${actor.name} (${actor.email})` : ACTOR_CONFIG[r as keyof typeof ACTOR_CONFIG]?.label ?? r;
  }).join(", ");

  const facts: Array<{ name: string; value: string }> = [
    { name: "Project", value: project.name },
    { name: "Document", value: config.label },
    { name: "From", value: fromLabel },
  ];
  if (toActors) facts.push({ name: "To", value: toActors });
  if (comment) facts.push({ name: "Comment", value: comment });

  const card = {
    "@type": "MessageCard",
    "@context": "http://schema.org/extensions",
    themeColor: colorMap[action],
    summary: titleMap[action],
    sections: [{
      activityTitle: `**${titleMap[action]}**`,
      activitySubtitle: project.name,
      facts,
      markdown: true,
    }],
  };

  try {
    await fetch(teamsWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(card),
    });
  } catch {
    // Non-fatal
  }
}
