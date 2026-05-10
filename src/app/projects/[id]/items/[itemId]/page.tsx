"use client";

import { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  WorkItem, ACTOR_CONFIG, WORK_ITEM_TYPE_CONFIG, PRIORITY_CONFIG,
} from "@/lib/types";
import { getWorkflow, computeStepStatus, getActorQueue } from "@/lib/workflow";
import { useRole } from "@/context/RoleContext";
import WorkflowStepper from "@/components/WorkflowStepper";
import StepEditor from "@/components/StepEditor";
import HandoffTimeline from "@/components/HandoffTimeline";
import { cn, formatDate } from "@/lib/utils";
import { ArrowLeft, Trash2, Users, ChevronDown, ChevronUp } from "lucide-react";

export default function WorkItemPage({ params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { id, itemId } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const { getRoleForProject } = useRole();
  const currentRole = getRoleForProject(id);

  const [item, setItem] = useState<WorkItem | null>(null);
  const [activeStep, setActiveStep] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [showTeam, setShowTeam] = useState(false);

  useEffect(() => {
    fetch(`/api/projects/${id}/items/${itemId}`)
      .then((r) => r.json())
      .then((data: WorkItem) => {
        setItem(data);

        const paramStep = searchParams.get("step");
        if (paramStep) {
          setActiveStep(paramStep);
        } else {
          const queue = getActorQueue(data, currentRole);
          const first = queue[0]?.stepId;
          if (first) {
            setActiveStep(first);
          } else {
            const workflow = getWorkflow(data.type);
            const firstOpen = workflow.find((s) => computeStepStatus(data, s.id) !== "locked");
            setActiveStep(firstOpen?.id ?? workflow[0]?.id ?? "");
          }
        }
        setLoading(false);
      });
  }, [id, itemId, currentRole]);

  async function handleDelete() {
    if (!confirm("Delete this work item and all its specs?")) return;
    await fetch(`/api/projects/${id}/items/${itemId}`, { method: "DELETE" });
    router.push(`/projects/${id}`);
  }

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400 text-sm">Loading…</div>;
  if (!item) return (
    <div className="p-8 text-center text-slate-500">
      Item not found. <Link href={`/projects/${id}`} className="text-blue-600 underline">Go back</Link>
    </div>
  );

  const workflow = getWorkflow(item.type);
  const approvedCount = workflow.filter((s) => item.steps[s.id]?.status === "approved").length;
  const myQueue = getActorQueue(item, currentRole);
  const typeConf = WORK_ITEM_TYPE_CONFIG[item.type];
  const priorityConf = item.priority ? PRIORITY_CONFIG[item.priority] : null;

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between gap-4 max-w-5xl mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <Link href={`/projects/${id}`} className="text-slate-400 hover:text-slate-700 shrink-0">
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0", typeConf.bg, typeConf.color, typeConf.border)}>
                  {typeConf.label}
                </span>
                {priorityConf && (
                  <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0", priorityConf.bg, priorityConf.color)}>
                    {priorityConf.label}
                  </span>
                )}
                <h1 className="font-bold text-slate-900 text-lg truncate">{item.name}</h1>
              </div>
              <p className="text-xs text-slate-400">
                {formatDate(item.createdAt)} · {approvedCount}/{workflow.length} approved
                {myQueue.length > 0 && (
                  <span className="ml-2 text-blue-600 font-medium">
                    {myQueue.length} action{myQueue.length > 1 ? "s" : ""} needed from you
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowTeam(!showTeam)}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <Users size={14} />
              Team
              {showTeam ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-8 py-6 space-y-6">
          {/* Team panel */}
          {showTeam && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold text-slate-800 text-sm mb-3">Team</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(["pm","ux","ui","architect","developer","qa","security"] as const).map((role) => {
                  const actor = item.actors[role];
                  const c = ACTOR_CONFIG[role];
                  return (
                    <div key={role} className={cn("rounded-lg p-3 border", c.bg, c.border)}>
                      <p className={cn("text-xs font-semibold mb-1", c.color)}>{c.label}</p>
                      {actor
                        ? <><p className="text-sm font-medium text-slate-800">{actor.name}</p><p className="text-xs text-slate-500 truncate">{actor.email}</p></>
                        : <p className="text-xs text-slate-400 italic">Unassigned</p>
                      }
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Description (if set) */}
          {item.description && (
            <div className="bg-slate-50 rounded-xl border border-slate-200 px-5 py-3">
              <p className="text-sm text-slate-600">{item.description}</p>
            </div>
          )}

          {/* Workflow stepper */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <WorkflowStepper item={item} activeStep={activeStep} onSelectStep={setActiveStep} />
          </div>

          {/* Step editor */}
          {activeStep && (
            <StepEditor item={item} stepId={activeStep} onUpdate={setItem} />
          )}

          {/* Handoff timeline */}
          {item.handoffs.length > 0 && <HandoffTimeline item={item} />}
        </div>
      </div>
    </div>
  );
}
