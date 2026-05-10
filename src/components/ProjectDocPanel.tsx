"use client";

import { useState } from "react";
import {
  FileText, Sparkles, Pencil, Check, X, Loader2,
  Send, CheckCircle2, XCircle, Clock, Lock, ChevronDown, ChevronUp,
} from "lucide-react";
import { Project, ProjectDocument, ProjectDocConfig, ActorRole, ACTOR_CONFIG } from "@/lib/types";
import { cn, formatRelative } from "@/lib/utils";

type DocKey = "prd" | "constitution" | "analysis" | "plan" | "roadmap";

interface Props {
  docKey: DocKey;
  doc: ProjectDocument | undefined;
  config: ProjectDocConfig;
  project: Project;
  currentRole: ActorRole;
  onUpdate: (p: Project) => void;
}

const ACCENT: Record<DocKey, { icon: string; genBtn: string; saveBtn: string; ring: string; submitBtn: string }> = {
  prd:          { icon: "text-blue-500",    genBtn: "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100",       saveBtn: "bg-blue-600 hover:bg-blue-700",    ring: "focus:ring-blue-400",    submitBtn: "bg-blue-600 hover:bg-blue-700"    },
  constitution: { icon: "text-violet-500",  genBtn: "bg-violet-50 border-violet-200 text-violet-700 hover:bg-violet-100", saveBtn: "bg-violet-600 hover:bg-violet-700", ring: "focus:ring-violet-400", submitBtn: "bg-violet-600 hover:bg-violet-700" },
  analysis:     { icon: "text-amber-500",   genBtn: "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100",     saveBtn: "bg-amber-600 hover:bg-amber-700",   ring: "focus:ring-amber-400",   submitBtn: "bg-amber-600 hover:bg-amber-700"   },
  plan:         { icon: "text-emerald-500", genBtn: "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100", saveBtn: "bg-emerald-600 hover:bg-emerald-700", ring: "focus:ring-emerald-400", submitBtn: "bg-emerald-600 hover:bg-emerald-700" },
  roadmap:      { icon: "text-indigo-500",  genBtn: "bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100",    saveBtn: "bg-indigo-600 hover:bg-indigo-700",  ring: "focus:ring-indigo-400",  submitBtn: "bg-indigo-600 hover:bg-indigo-700"  },
};

export default function ProjectDocPanel({ docKey, doc, config, project, currentRole, onUpdate }: Props) {
  const accent = ACCENT[docKey];
  const isAuthor = currentRole === config.author;
  const isApprover = config.approvers.includes(currentRole);
  const status = doc?.status;
  const myApproval = doc?.approvals?.find((a) => a.role === currentRole);
  const canApprove = isApprover && status === "submitted" && !myApproval;

  const [show, setShow] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [submitComment, setSubmitComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [approveComment, setApproveComment] = useState("");
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState("");

  const url = `/api/projects/${project.id}/${docKey}`;

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: currentRole }) });
      if (!res.ok) throw new Error((await res.json()).error ?? "Generation failed");
      onUpdate(await res.json());
      setShow(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", content: draft, role: currentRole }) });
      if (!res.ok) throw new Error((await res.json()).error ?? "Save failed");
      onUpdate(await res.json());
      setEditing(false);
      setShow(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit", comment: submitComment || undefined }) });
      if (!res.ok) throw new Error((await res.json()).error ?? "Submit failed");
      onUpdate(await res.json());
      setShowSubmitForm(false);
      setSubmitComment("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Submit failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function approve(approvalAction: "approved" | "changes_requested") {
    setApproving(true);
    setError("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve", role: currentRole, approvalAction, comment: approveComment || undefined }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Action failed");
      onUpdate(await res.json());
      setApproveComment("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setApproving(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-2 flex-wrap">
          <FileText size={16} className={accent.icon} />
          <span className="font-semibold text-slate-800 text-sm">{config.label}</span>
          {config.specKitCommand && (
            <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">{config.specKitCommand}</span>
          )}
          <span className={cn(
            "text-[10px] font-semibold px-1.5 py-0.5 rounded border",
            ACTOR_CONFIG[config.author].bg, ACTOR_CONFIG[config.author].color, ACTOR_CONFIG[config.author].border
          )}>
            {ACTOR_CONFIG[config.author].short}
          </span>
          <StatusBadge status={status} />
          {doc?.generatedBy && (
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              Generated by <span className={cn("font-semibold", ACTOR_CONFIG[doc.generatedBy].color)}>{ACTOR_CONFIG[doc.generatedBy].short}</span>
              {doc.generatedAt && <span>· {formatRelative(doc.generatedAt)}</span>}
            </span>
          )}
          {doc?.updatedBy && doc.updatedBy !== doc.generatedBy && (
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              Edited by <span className={cn("font-semibold", ACTOR_CONFIG[doc.updatedBy].color)}>{ACTOR_CONFIG[doc.updatedBy].short}</span>
              · {formatRelative(doc.updatedAt)}
            </span>
          )}
          {doc && !doc.generatedBy && !doc.updatedBy && (
            <span className="text-[10px] text-slate-400">Updated {formatRelative(doc.updatedAt)}</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Author actions */}
          {isAuthor && !doc && !editing && (
            <button type="button" onClick={generate} disabled={generating}
              className={cn("flex items-center gap-1.5 text-xs px-3 py-1.5 border rounded-lg font-medium transition-colors", accent.genBtn)}>
              {generating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
              Generate with Claude
            </button>
          )}
          {isAuthor && doc && !editing && (
            <>
              <button type="button" onClick={generate} disabled={generating}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 text-slate-500 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                {generating ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                Regenerate
              </button>
              <button type="button" onClick={() => { setDraft(doc.content); setEditing(true); setShow(true); }}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors font-medium">
                <Pencil size={12} /> Edit
              </button>
              {config.approvers.length > 0 && !status && doc.content && (
                <button type="button" onClick={() => setShowSubmitForm(!showSubmitForm)}
                  className={cn("flex items-center gap-1.5 text-xs px-3 py-1.5 border rounded-lg font-medium transition-colors", accent.genBtn)}>
                  <Send size={12} /> Submit for Review
                </button>
              )}
              {config.approvers.length > 0 && status === "draft" && (
                <button type="button" onClick={() => setShowSubmitForm(!showSubmitForm)}
                  className={cn("flex items-center gap-1.5 text-xs px-3 py-1.5 border rounded-lg font-medium transition-colors", accent.genBtn)}>
                  <Send size={12} /> Submit for Review
                </button>
              )}
              {status === "changes_requested" && (
                <button type="button" onClick={() => setShowSubmitForm(!showSubmitForm)}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-orange-50 border border-orange-200 text-orange-700 rounded-lg hover:bg-orange-100 transition-colors font-medium">
                  <Send size={12} /> Resubmit
                </button>
              )}
            </>
          )}

          {editing ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setEditing(false)} className="flex items-center gap-1 text-xs px-2 py-1.5 text-slate-500">
                <X size={12} /> Cancel
              </button>
              <button type="button" onClick={save} disabled={saving}
                className={cn("flex items-center gap-1.5 text-xs px-3 py-1.5 disabled:opacity-50 text-white rounded-lg font-medium", accent.saveBtn)}>
                {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                Save & sync to git
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setShow(!show)} className="text-xs text-slate-400 hover:text-slate-600 px-2 py-1.5">
              {show ? "Hide" : "Show"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mx-5 mb-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{error}</div>
      )}

      {/* Submit form */}
      {showSubmitForm && isAuthor && (
        <div className="border-t border-slate-100 px-5 py-4 bg-slate-50 space-y-3">
          <p className="text-sm font-medium text-slate-700">
            Submit to {config.approvers.map((r) => ACTOR_CONFIG[r].label).join(" & ")} for approval
          </p>
          <textarea value={submitComment} onChange={(e) => setSubmitComment(e.target.value)}
            placeholder="Add a handoff note (optional)…" rows={2}
            className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white" />
          <div className="flex gap-2">
            <button type="button" onClick={submit} disabled={submitting}
              className={cn("flex items-center gap-1.5 px-4 py-2 disabled:opacity-50 text-white text-sm font-medium rounded-lg", accent.submitBtn)}>
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              Confirm
            </button>
            <button type="button" onClick={() => { setShowSubmitForm(false); setSubmitComment(""); }} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
          </div>
        </div>
      )}

      {/* Status banners */}
      {status === "submitted" && (
        <div className="border-t border-amber-100 bg-amber-50 px-5 py-3 flex items-center gap-2">
          <Clock size={14} className="text-amber-500 shrink-0" />
          <p className="text-xs text-amber-700">
            In review — waiting on {config.approvers.map((r) => {
              const acted = doc?.approvals?.some((a) => a.role === r);
              return <span key={r} className={cn("font-semibold mx-0.5", acted ? "line-through opacity-50" : "")}>{ACTOR_CONFIG[r].label}</span>;
            })}
          </p>
        </div>
      )}

      {status === "approved" && (
        <div className="border-t border-emerald-100 bg-emerald-50 px-5 py-3 space-y-1">
          {doc?.approvals?.filter((a) => a.action === "approved").map((a) => (
            <div key={a.id} className="flex items-center gap-2 text-xs text-emerald-700">
              <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
              <span className="font-semibold">{a.actorName ?? ACTOR_CONFIG[a.role].label}</span>
              <span className="text-emerald-600">approved</span>
              <span className="text-emerald-500">· {formatRelative(a.timestamp)}</span>
            </div>
          ))}
        </div>
      )}

      {status === "changes_requested" && (
        <div className="border-t border-orange-100 bg-orange-50 px-5 py-3 space-y-1">
          {doc?.approvals?.filter((a) => a.action === "changes_requested").map((a) => (
            <div key={a.id} className="flex items-start gap-2 text-xs text-orange-700">
              <XCircle size={13} className="mt-0.5 shrink-0 text-orange-500" />
              <span>
                <span className="font-semibold">{a.actorName ?? ACTOR_CONFIG[a.role].label}</span> requested changes{a.comment ? `: "${a.comment}"` : ""}
                <span className="ml-1 text-orange-500">· {formatRelative(a.timestamp)}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Approval gate */}
      {canApprove && (
        <div className="border-t border-slate-100 px-5 py-4 space-y-3 bg-slate-50">
          <p className="text-sm font-semibold text-slate-700">Your approval is needed</p>
          <textarea value={approveComment} onChange={(e) => setApproveComment(e.target.value)}
            placeholder="Leave a comment (optional)…" rows={2}
            className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white" />
          <div className="flex gap-2">
            <button type="button" onClick={() => approve("approved")} disabled={approving}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg">
              <CheckCircle2 size={14} /> Approve
            </button>
            <button type="button" onClick={() => approve("changes_requested")} disabled={approving}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg">
              <XCircle size={14} /> Request Changes
            </button>
          </div>
        </div>
      )}

      {/* Non-author, non-approver, no content yet */}
      {!isAuthor && !doc && (
        <div className="border-t border-slate-100 px-5 py-4 flex items-center gap-2 text-slate-400">
          <Lock size={14} />
          <p className="text-sm italic">Waiting for {ACTOR_CONFIG[config.author].label} to write this document.</p>
        </div>
      )}

      {/* Content */}
      {show && (
        <div className="border-t border-slate-100 px-5 py-4">
          {editing ? (
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)}
              className={cn("w-full h-[60vh] border border-slate-200 rounded-xl p-4 text-sm font-mono text-slate-800 resize-none focus:outline-none focus:ring-2 bg-white", accent.ring)}
              spellCheck={false} />
          ) : doc ? (
            <div className="prose-spec text-sm text-slate-700 whitespace-pre-wrap">{doc.content}</div>
          ) : isAuthor ? (
            <p className="text-sm text-slate-400 italic">No content yet — generate with Claude or write it manually.</p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status?: string }) {
  if (!status || status === "draft") return null;
  const map: Record<string, string> = {
    submitted:         "bg-amber-100 text-amber-700",
    approved:          "bg-emerald-100 text-emerald-700",
    changes_requested: "bg-orange-100 text-orange-700",
  };
  const label: Record<string, string> = {
    submitted:         "In Review",
    approved:          "Approved",
    changes_requested: "Changes Requested",
  };
  return (
    <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded-full", map[status])}>
      {label[status] ?? status}
    </span>
  );
}
