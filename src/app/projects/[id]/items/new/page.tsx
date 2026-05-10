"use client";

import { useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { WorkItemType, WORK_ITEM_TYPE_CONFIG } from "@/lib/types";
import { useRole } from "@/context/RoleContext";
import { cn } from "@/lib/utils";
import { ArrowLeft, Loader2 } from "lucide-react";

const TYPES: WorkItemType[] = ["feature", "change_request", "bug", "spike"];

export default function NewItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { getRoleForProject } = useRole();
  const currentRole = getRoleForProject(id);

  const [type, setType] = useState<WorkItemType>("feature");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"p0" | "p1" | "p2" | "p3">("p2");
  const [creating, setCreating] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    const res = await fetch(`/api/projects/${id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, name: name.trim(), description: description.trim(), priority, createdBy: currentRole }),
    });
    const item = await res.json();
    router.push(`/projects/${id}/items/${item.id}`);
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Link href={`/projects/${id}`} className="text-slate-400 hover:text-slate-700">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-xl font-bold text-slate-900">New Work Item</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Type selector */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-3">Item type</label>
          <div className="grid grid-cols-2 gap-3">
            {TYPES.map((t) => {
              const conf = WORK_ITEM_TYPE_CONFIG[t];
              const isActive = type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    "p-4 rounded-xl border-2 text-left transition-all",
                    isActive ? cn(conf.bg, conf.border, "shadow-sm") : "border-slate-200 hover:border-slate-300 bg-white"
                  )}
                >
                  <p className={cn("text-sm font-semibold mb-0.5", isActive ? conf.color : "text-slate-700")}>
                    {conf.label}
                  </p>
                  <p className="text-xs text-slate-500">{conf.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              type === "feature"        ? "e.g. User authentication with OAuth" :
              type === "change_request" ? "e.g. Change email notification cadence" :
              type === "bug"            ? "e.g. Payment fails for non-US cards" :
              "e.g. Evaluate GraphQL vs REST for new API"
            }
            required
            className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Provide context for the AI to generate better artifacts…"
            rows={4}
            className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        {/* Priority */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Priority</label>
          <div className="flex gap-2">
            {(["p0","p1","p2","p3"] as const).map((p) => {
              const labels = { p0: "P0 · Critical", p1: "P1 · High", p2: "P2 · Normal", p3: "P3 · Low" };
              const colors = {
                p0: { active: "bg-red-600 text-white border-red-600",    inactive: "border-slate-200 text-slate-600 hover:border-red-200" },
                p1: { active: "bg-orange-500 text-white border-orange-500", inactive: "border-slate-200 text-slate-600 hover:border-orange-200" },
                p2: { active: "bg-blue-600 text-white border-blue-600",   inactive: "border-slate-200 text-slate-600 hover:border-blue-200" },
                p3: { active: "bg-slate-500 text-white border-slate-500", inactive: "border-slate-200 text-slate-600 hover:border-slate-300" },
              };
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors",
                    priority === p ? colors[p].active : colors[p].inactive
                  )}
                >
                  {labels[p]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={creating || !name.trim()}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {creating ? <Loader2 size={14} className="animate-spin" /> : null}
            Create {WORK_ITEM_TYPE_CONFIG[type].label}
          </button>
          <Link
            href={`/projects/${id}`}
            className="px-6 py-2.5 text-sm text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
