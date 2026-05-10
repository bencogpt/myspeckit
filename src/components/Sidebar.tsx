"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Settings, FolderOpen, BookOpen, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRole } from "@/context/RoleContext";
import { ACTOR_CONFIG, ActorRole } from "@/lib/types";
import { useState } from "react";

const ROLES: ActorRole[] = ["pm", "ux", "ui", "architect", "developer", "qa", "security"];

const nav = [
  { href: "/",         label: "My Queue",  icon: LayoutDashboard },
  { href: "/projects", label: "Projects",  icon: FolderOpen },
  { href: "/settings", label: "Settings",  icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { currentRole, setCurrentRole } = useRole();
  const [open, setOpen] = useState(false);
  const config = ACTOR_CONFIG[currentRole];

  return (
    <aside className="w-[260px] shrink-0 bg-slate-900 text-slate-100 flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 pt-5 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-blue-500 flex items-center justify-center">
            <BookOpen size={14} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">SpecKit</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest">SDD Platform</p>
          </div>
        </div>
      </div>

      {/* Role switcher */}
      <div className="px-4 py-3 border-b border-slate-800">
        <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Acting as</p>
        <div className="relative">
          <button
            onClick={() => setOpen(!open)}
            className={cn(
              "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors",
              config.bg, config.color, config.border
            )}
          >
            <span>{config.label}</span>
            <ChevronDown size={13} className={cn("transition-transform", open && "rotate-180")} />
          </button>

          {open && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-700 rounded-lg overflow-hidden shadow-xl z-50">
              {ROLES.map((role) => {
                const c = ACTOR_CONFIG[role];
                return (
                  <button
                    key={role}
                    onClick={() => { setCurrentRole(role); setOpen(false); }}
                    className={cn(
                      "w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors",
                      role === currentRole
                        ? "bg-slate-700 text-white"
                        : "text-slate-300 hover:bg-slate-700 hover:text-white"
                    )}
                  >
                    <span className={cn("text-xs font-bold w-10 shrink-0 rounded px-1 py-0.5 text-center", c.color, c.bg)}>
                      {c.short}
                    </span>
                    {c.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                active
                  ? "bg-slate-700 text-white font-medium"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-800">
        <p className="text-[11px] text-slate-500">
          Powered by <span className="text-slate-300">Claude AI</span> + spec-kit
        </p>
      </div>
    </aside>
  );
}
