"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { WorkItem, ACTOR_CONFIG, WORK_ITEM_TYPE_CONFIG } from "@/lib/types";
import { useRole } from "@/context/RoleContext";
import { getActorQueue, getStep, getWorkflow, computeStepStatus } from "@/lib/workflow";
import { cn, formatRelative } from "@/lib/utils";
import {
  Plus, Layers, ArrowRight, Clock,
  Pencil, ShieldCheck, Inbox, FolderOpen,
} from "lucide-react";

type QueueItem = WorkItem & { project: { id: string; name: string } };

export default function DashboardPage() {
  const { currentRole, getRoleForProject } = useRole();
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/queue")
      .then((r) => r.json())
      .then((data: QueueItem[]) => { setItems(data); setLoading(false); });
  }, []);

  const config = ACTOR_CONFIG[currentRole];

  const authorQueue: Array<{ item: QueueItem; stepId: string }> = [];
  const approvalQueue: Array<{ item: QueueItem; stepId: string }> = [];

  for (const item of items) {
    const roleForProject = getRoleForProject(item.project.id);
    for (const q of getActorQueue(item, roleForProject)) {
      if (q.action === "author") authorQueue.push({ item, stepId: q.stepId });
      else approvalQueue.push({ item, stepId: q.stepId });
    }
  }

  const total = authorQueue.length + approvalQueue.length;

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400 text-sm">Loading…</div>;
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={cn("text-xs font-bold px-2 py-1 rounded border", config.bg, config.color, config.border)}>
              {config.short}
            </span>
            <h1 className="text-2xl font-bold text-slate-900">My Queue</h1>
          </div>
          <p className="text-slate-500 text-sm">
            {total > 0 ? `${total} item${total > 1 ? "s" : ""} need your attention` : "You're all caught up"}
          </p>
        </div>
        <Link
          href="/projects"
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
        >
          <FolderOpen size={16} />
          Projects
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-8">
          {authorQueue.length > 0 && (
            <Section icon={<Pencil size={15} />} title="Needs your work" count={authorQueue.length} color="blue">
              {authorQueue.map(({ item, stepId }) => (
                <QueueCard key={`${item.id}-${stepId}`} item={item} stepId={stepId} type="author" />
              ))}
            </Section>
          )}

          {approvalQueue.length > 0 && (
            <Section icon={<ShieldCheck size={15} />} title="Awaiting your approval" count={approvalQueue.length} color="amber">
              {approvalQueue.map(({ item, stepId }) => (
                <QueueCard key={`${item.id}-${stepId}`} item={item} stepId={stepId} type="approve" />
              ))}
            </Section>
          )}

          <Section icon={<Layers size={15} />} title="All work items" count={items.length} color="slate">
            {items.map((item) => (
              <WorkItemRow key={item.id} item={item} />
            ))}
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({
  icon, title, count, color, children,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
  color: "blue" | "amber" | "slate";
  children: React.ReactNode;
}) {
  const colors = {
    blue:  "text-blue-600 bg-blue-50 border-blue-200",
    amber: "text-amber-600 bg-amber-50 border-amber-200",
    slate: "text-slate-600 bg-slate-50 border-slate-200",
  };
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className={cn("flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-full border", colors[color])}>
          {icon}{title}
        </span>
        <span className="text-xs text-slate-400 font-medium">{count}</span>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function QueueCard({ item, stepId, type }: { item: QueueItem; stepId: string; type: "author" | "approve" }) {
  const def = getStep(item.type, stepId);
  const typeConf = WORK_ITEM_TYPE_CONFIG[item.type];
  return (
    <Link
      href={`/projects/${item.projectId}/items/${item.id}?step=${stepId}`}
      className={cn(
        "flex items-center justify-between gap-4 p-4 bg-white rounded-xl border transition-all hover:shadow-md group",
        type === "author" ? "border-blue-200 hover:border-blue-300" : "border-amber-200 hover:border-amber-300"
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0",
          type === "author" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"
        )}>
          {def?.shortLabel?.slice(0, 3) ?? "?"}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded", typeConf.bg, typeConf.color)}>
              {typeConf.label}
            </span>
            <span className="text-[10px] text-slate-400">{item.project.name}</span>
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
          <p className="text-xs text-slate-500">{def?.label}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className={cn(
          "text-xs px-2 py-1 rounded-full font-medium",
          type === "author" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-700"
        )}>
          {type === "author" ? "Write" : "Review"}
        </span>
        <ArrowRight size={14} className="text-slate-400 group-hover:text-slate-700 transition-colors" />
      </div>
    </Link>
  );
}

function WorkItemRow({ item }: { item: QueueItem }) {
  const workflow = getWorkflow(item.type);
  const approvedCount = workflow.filter((s) => item.steps[s.id]?.status === "approved").length;
  const typeConf = WORK_ITEM_TYPE_CONFIG[item.type];

  const activeStep = workflow.find((s) => {
    const st = computeStepStatus(item, s.id);
    return st === "in_progress" || st === "submitted" || st === "open";
  });

  return (
    <Link
      href={`/projects/${item.projectId}/items/${item.id}`}
      className="flex items-center gap-4 p-4 bg-white rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0", typeConf.bg, typeConf.color)}>
            {typeConf.label}
          </span>
          <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
            {item.name}
          </p>
          {activeStep && (
            <span className="text-[10px] text-slate-400 font-medium shrink-0">→ {activeStep.shortLabel}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">{item.project.name}</span>
          <div className="flex gap-0.5 flex-1 max-w-[140px]">
            {workflow.map((s) => {
              const st = item.steps[s.id]?.status;
              return (
                <div key={s.id} className={cn(
                  "flex-1 h-1 rounded-full",
                  st === "approved"    ? "bg-emerald-400" :
                  st === "submitted"   ? "bg-amber-400" :
                  st === "in_progress" ? "bg-blue-400" :
                  "bg-slate-200"
                )} />
              );
            })}
          </div>
          <span className="text-xs text-slate-400">{approvedCount}/{workflow.length}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-xs text-slate-400 flex items-center gap-1">
          <Clock size={11} />
          {formatRelative(item.updatedAt)}
        </span>
        <ArrowRight size={14} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
        <Inbox size={28} className="text-slate-400" />
      </div>
      <h2 className="text-lg font-semibold text-slate-700 mb-2">No work items yet</h2>
      <p className="text-sm text-slate-500 max-w-sm mb-6">
        Create a project, then add features, bugs, or spikes to start the SDD workflow.
      </p>
      <Link
        href="/projects"
        className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
      >
        <Plus size={16} />
        Go to Projects
      </Link>
    </div>
  );
}
