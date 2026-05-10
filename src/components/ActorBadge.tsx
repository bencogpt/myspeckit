import { cn } from "@/lib/utils";
import { ACTOR_CONFIG, ActorRole, Actor } from "@/lib/types";
import { User } from "lucide-react";

interface ActorBadgeProps {
  role: ActorRole;
  actor?: Actor;
  size?: "sm" | "md";
}

export default function ActorBadge({ role, actor, size = "md" }: ActorBadgeProps) {
  const config = ACTOR_CONFIG[role];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium rounded-full",
        config.bg,
        config.color,
        config.border,
        "border",
        size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-2.5 py-1"
      )}
    >
      <User size={size === "sm" ? 10 : 12} />
      {actor ? actor.name : config.label}
    </span>
  );
}
