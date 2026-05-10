"use client";

import { useState } from "react";
import { WorkItem, ActorRole, ACTOR_CONFIG } from "@/lib/types";
import { getStep, getPendingApprovers } from "@/lib/workflow";
import { cn } from "@/lib/utils";
import { CheckCircle2, XCircle, Clock, MessageSquare, ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  item: WorkItem;
  stepId: string;
  currentRole: ActorRole;
  onUpdate: (i: WorkItem) => void;
}

export default function ApprovalGate({ item, stepId, currentRole, onUpdate }: Props) {
  const def = getStep(item.type, stepId);
  const step = item.steps[stepId];
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState(true);

  if (!def) return null;

  const isApprover = def.approvers.includes(currentRole);
  const myApproval = step?.approvals?.find((a) => a.role === currentRole);
  const canAct = isApprover && step?.status === "submitted" && !myApproval;

  async function act(action: "approved" | "changes_requested") {
    setSubmitting(true);
    const res = await fetch(`/api/projects/${item.projectId}/items/${item.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stepId, role: currentRole, action, comment: comment || undefined }),
    });
    const updated = await res.json();
    onUpdate(updated);
    setComment("");
    setSubmitting(false);
  }

  return (
    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-700">Approval Gate</span>
          <ApprovalSummaryBadge item={item} stepId={stepId} />
        </div>
        {expanded ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
      </button>

      {expanded && (
        <div className="px-5 pb-4 border-t border-slate-100 pt-3 space-y-3">
          <div className="space-y-2">
            {def.approvers.map((role) => {
              const approval = step?.approvals?.find((a) => a.role === role);
              const config = ACTOR_CONFIG[role];
              const actor = item.actors[role];
              return (
                <div key={role} className="flex items-start gap-2.5">
                  <StatusIcon action={approval?.action} pending={step?.status === "submitted"} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={cn("text-xs font-semibold", config.color)}>{config.label}</span>
                      {actor && <span className="text-xs text-slate-400">— {actor.name}</span>}
                    </div>
                    {approval?.comment && (
                      <p className="text-xs text-slate-500 mt-0.5 italic">"{approval.comment}"</p>
                    )}
                    {!approval && step?.status === "submitted" && (
                      <p className="text-xs text-slate-400 mt-0.5">Awaiting review</p>
                    )}
                    {!approval && step?.status !== "submitted" && (
                      <p className="text-xs text-slate-300 mt-0.5">Not yet submitted</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {canAct && (
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Leave a comment (optional)…"
                rows={2}
                className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => act("approved")}
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <CheckCircle2 size={14} />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => act("changes_requested")}
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <MessageSquare size={14} />
                  Request Changes
                </button>
              </div>
            </div>
          )}

          {myApproval && (
            <div className="border-t border-slate-100 pt-2">
              <p className="text-xs text-slate-400">
                You {myApproval.action === "approved" ? "approved" : "requested changes on"} this step.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatusIcon({ action, pending }: { action?: string; pending?: boolean }) {
  if (action === "approved")
    return <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 shrink-0" />;
  if (action === "changes_requested")
    return <XCircle size={16} className="text-amber-500 mt-0.5 shrink-0" />;
  if (pending)
    return <Clock size={16} className="text-slate-400 mt-0.5 shrink-0" />;
  return <div className="w-4 h-4 rounded-full border-2 border-slate-200 mt-0.5 shrink-0" />;
}

function ApprovalSummaryBadge({ item, stepId }: { item: WorkItem; stepId: string }) {
  const step = item.steps[stepId];
  const def = getStep(item.type, stepId);
  if (!def) return null;
  const approvedCount = def.approvers.filter((r) =>
    step?.approvals?.some((a) => a.role === r && a.action === "approved")
  ).length;

  const status = step?.status;
  if (status === "approved")
    return <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Approved</span>;
  if (status === "changes_requested")
    return <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Changes Requested</span>;
  if (status === "submitted")
    return <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">{approvedCount}/{def.approvers.length} approved</span>;
  return <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">Not submitted</span>;
}
