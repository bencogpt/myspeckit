import { WorkItem, ACTOR_CONFIG } from "@/lib/types";
import { getStep, getWorkflow, computeStepStatus } from "@/lib/workflow";
import { ArrowRight, CheckCircle2, AlertCircle, Send, Unlock, GitCommit } from "lucide-react";
import { cn, formatRelative } from "@/lib/utils";

const EVENT_ICONS: Record<string, React.ReactNode> = {
  submitted:         <Send size={12} className="text-amber-500" />,
  approved:          <CheckCircle2 size={12} className="text-emerald-500" />,
  changes_requested: <AlertCircle size={12} className="text-orange-500" />,
  unlocked:          <Unlock size={12} className="text-blue-500" />,
};

const EVENT_LABELS: Record<string, string> = {
  submitted:         "submitted for review",
  approved:          "approved",
  changes_requested: "requested changes on",
  unlocked:          "unlocked",
};

export default function HandoffTimeline({ item }: { item: WorkItem }) {
  if (item.handoffs.length === 0) return null;

  const workflow = getWorkflow(item.type);
  const pendingSteps = workflow.filter((def) => {
    const st = computeStepStatus(item, def.id);
    return st === "submitted";
  });
  const approvedSteps = workflow.filter((def) => item.steps[def.id]?.status === "approved");

  return (
    <div className="space-y-3">
      {/* Pending reviews banner */}
      {pendingSteps.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-amber-700 mb-2 uppercase tracking-wide">Pending Reviews</p>
          <div className="space-y-2">
            {pendingSteps.map((def) => {
              const pendingApprovers = def.approvers.filter(
                (r) => !item.steps[def.id]?.approvals?.some((a) => a.role === r && a.action === "approved")
              );
              return (
                <div key={def.id} className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-amber-800">{def.shortLabel}</span>
                  <ArrowRight size={10} className="text-amber-300" />
                  {pendingApprovers.map((r) => {
                    const actor = item.actors[r];
                    const c = ACTOR_CONFIG[r];
                    return (
                      <span key={r} className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded border", c.bg, c.color, c.border)}>
                        {actor?.name ?? c.label}
                      </span>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Git commits summary */}
      {approvedSteps.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 flex items-center gap-2 flex-wrap">
          <GitCommit size={13} className="text-emerald-500 shrink-0" />
          <span className="text-xs text-emerald-700 font-medium">Committed to git:</span>
          {approvedSteps.map((def) => (
            <span key={def.id} className="text-[10px] font-mono bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">
              {def.id}.md
            </span>
          ))}
        </div>
      )}

      {/* History */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-800 text-sm mb-4">Handoff History</h3>
        <div className="space-y-3">
          {[...item.handoffs].reverse().map((h) => {
            const fromConfig = ACTOR_CONFIG[h.fromRole];
            const stepDef = getStep(item.type, h.stepId);
            return (
              <div key={h.id} className="flex items-start gap-3 text-sm">
                <div className="mt-0.5">{EVENT_ICONS[h.type]}</div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <span className={cn("text-xs font-semibold px-1.5 py-0.5 rounded", fromConfig.bg, fromConfig.color)}>
                      {fromConfig.short}
                    </span>
                    <span className="text-slate-500 text-xs">{EVENT_LABELS[h.type]}</span>
                    <span className="font-medium text-slate-700 text-xs">{stepDef?.shortLabel ?? h.stepId}</span>
                    {h.toRoles.length > 0 && h.type !== "unlocked" && (
                      <>
                        <ArrowRight size={10} className="text-slate-300" />
                        {h.toRoles.map((r) => {
                          const c = ACTOR_CONFIG[r];
                          return (
                            <span key={r} className={cn("text-xs font-semibold px-1.5 py-0.5 rounded", c.bg, c.color)}>
                              {c.short}
                            </span>
                          );
                        })}
                      </>
                    )}
                    {h.type === "approved" && (
                      <span className="text-[10px] text-emerald-500 flex items-center gap-0.5 ml-1">
                        <GitCommit size={9} />
                        git
                      </span>
                    )}
                  </div>
                  {h.comment && <p className="text-xs text-slate-400 mt-0.5 italic">"{h.comment}"</p>}
                  <p className="text-[11px] text-slate-300 mt-0.5">{formatRelative(h.timestamp)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
