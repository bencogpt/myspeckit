import Link from "next/link";
import { WorkItem, ACTOR_CONFIG, WORK_ITEM_TYPE_CONFIG, PRIORITY_CONFIG } from "@/lib/types";
import { getWorkflow, computeStepStatus } from "@/lib/workflow";
import { formatRelative } from "@/lib/utils";
import { ArrowRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export default function FeatureCard({ item }: { item: WorkItem }) {
  const workflow = getWorkflow(item.type);
  const approvedCount = workflow.filter((s) => item.steps[s.id]?.status === "approved").length;
  const typeConf = WORK_ITEM_TYPE_CONFIG[item.type];
  const priorityConf = item.priority ? PRIORITY_CONFIG[item.priority] : null;
  const activeStep = workflow.find((s) => {
    const st = computeStepStatus(item, s.id);
    return st === "in_progress" || st === "submitted" || st === "open";
  });

  return (
    <Link
      href={`/projects/${item.projectId}/items/${item.id}`}
      className="block bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-md transition-all group"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-1.5">
          <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded border", typeConf.bg, typeConf.color, typeConf.border)}>
            {typeConf.label}
          </span>
          {priorityConf && (
            <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded", priorityConf.bg, priorityConf.color)}>
              {priorityConf.label}
            </span>
          )}
        </div>
        {activeStep && (
          <span className={cn("shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border", ACTOR_CONFIG[activeStep.author].bg, ACTOR_CONFIG[activeStep.author].color, ACTOR_CONFIG[activeStep.author].border)}>
            {activeStep.shortLabel}
          </span>
        )}
      </div>
      <p className="font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors mb-1">{item.name}</p>
      <p className="text-xs text-slate-500 line-clamp-2 mb-3">{item.description}</p>

      <div className="flex gap-0.5 mb-2">
        {workflow.map((s) => {
          const st = item.steps[s.id]?.status;
          return (
            <div key={s.id} title={s.shortLabel} className={cn(
              "flex-1 h-1.5 rounded-full",
              st === "approved"          ? "bg-emerald-400" :
              st === "submitted"         ? "bg-amber-400" :
              st === "changes_requested" ? "bg-orange-400" :
              st === "in_progress"       ? "bg-blue-400" :
              "bg-slate-200"
            )} />
          );
        })}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1"><Clock size={10} />{formatRelative(item.updatedAt)}</span>
        <span>{approvedCount}/{workflow.length} approved</span>
        <ArrowRight size={13} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
      </div>
    </Link>
  );
}
