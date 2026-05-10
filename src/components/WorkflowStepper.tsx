import { WorkItem, ACTOR_CONFIG } from "@/lib/types";
import { getWorkflow, computeStepStatus } from "@/lib/workflow";
import { Check, Lock, Clock, AlertCircle, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  item: WorkItem;
  activeStep: string;
  onSelectStep: (stepId: string) => void;
}

export default function WorkflowStepper({ item, activeStep, onSelectStep }: Props) {
  const workflow = getWorkflow(item.type);
  return (
    <div className="flex items-start gap-0 overflow-x-auto pb-1">
      {workflow.map((def, idx) => {
        const status = computeStepStatus(item, def.id);
        const isActive = def.id === activeStep;
        const actorConfig = ACTOR_CONFIG[def.author];

        return (
          <div key={def.id} className="flex items-center">
            <button
              onClick={() => onSelectStep(def.id)}
              disabled={status === "locked"}
              className={cn(
                "flex flex-col items-center gap-1.5 px-3 py-2.5 rounded-lg transition-all min-w-[96px] border",
                isActive
                  ? "bg-blue-50 border-blue-200 shadow-sm"
                  : status === "approved"
                    ? "border-emerald-100 bg-emerald-50/40"
                    : "border-transparent",
                status === "locked" ? "opacity-35 cursor-not-allowed" : "hover:bg-slate-50 cursor-pointer",
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors",
                status === "approved"           ? "bg-emerald-500 border-emerald-500 text-white" :
                status === "submitted"          ? "bg-amber-400 border-amber-400 text-white" :
                status === "changes_requested"  ? "bg-orange-400 border-orange-400 text-white" :
                status === "in_progress"        ? "bg-blue-500 border-blue-500 text-white" :
                status === "open"               ? "bg-white border-blue-400 text-blue-600" :
                                                  "bg-white border-slate-300 text-slate-400"
              )}>
                {status === "approved"          ? <Check size={14} /> :
                 status === "locked"            ? <Lock size={12} /> :
                 status === "submitted"         ? <Clock size={13} /> :
                 status === "changes_requested" ? <AlertCircle size={13} /> :
                 <span className="text-xs">{idx + 1}</span>}
              </div>

              <div className="text-center space-y-0.5">
                <p className={cn(
                  "text-[11px] font-semibold leading-tight",
                  isActive ? "text-blue-700" : status === "approved" ? "text-emerald-700" : "text-slate-600"
                )}>
                  {def.shortLabel}
                </p>
                <span className={cn(
                  "text-[9px] font-medium px-1 py-0.5 rounded inline-block",
                  actorConfig.bg, actorConfig.color
                )}>
                  {actorConfig.short}
                </span>
                {def.specKitCommand && (
                  <p className="text-[8px] font-mono text-slate-400 leading-tight truncate max-w-[88px]">
                    {def.specKitCommand}
                  </p>
                )}
              </div>
            </button>

            {idx < workflow.length - 1 && (
              <ChevronRight size={14} className={cn(
                "shrink-0 mx-0.5",
                status === "approved" ? "text-emerald-300" : "text-slate-200"
              )} />
            )}
          </div>
        );
      })}
    </div>
  );
}
