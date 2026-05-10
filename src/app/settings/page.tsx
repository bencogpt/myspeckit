"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  KeyRound,
  Link2,
  Bell,
  CheckCircle2,
  XCircle,
  Loader2,
  Save,
} from "lucide-react";

interface SettingsForm {
  anthropicApiKey: string;
  confluenceBaseUrl: string;
  confluenceEmail: string;
  confluenceApiToken: string;
  confluenceSpaceKey: string;
  teamsWebhookUrl: string;
}

export default function SettingsPage() {
  const [form, setForm] = useState<SettingsForm>({
    anthropicApiKey: "",
    confluenceBaseUrl: "",
    confluenceEmail: "",
    confluenceApiToken: "",
    confluenceSpaceKey: "DEV",
    teamsWebhookUrl: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingConfluence, setTestingConfluence] = useState(false);
  const [confluenceStatus, setConfluenceStatus] = useState<"untested" | "ok" | "fail">("untested");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data: SettingsForm) => {
        setForm(data);
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleTestConfluence() {
    setTestingConfluence(true);
    setConfluenceStatus("untested");
    // Save first so the test uses latest credentials
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test-confluence" }),
    });
    const { ok } = await res.json();
    setConfluenceStatus(ok ? "ok" : "fail");
    setTestingConfluence(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400 text-sm">
        Loading…
      </div>
    );
  }

  const field = (
    label: string,
    key: keyof SettingsForm,
    opts?: { type?: string; placeholder?: string; hint?: string }
  ) => (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input
        type={opts?.type ?? "text"}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        placeholder={opts?.placeholder}
        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 font-mono"
      />
      {opts?.hint && <p className="text-xs text-slate-400 mt-1">{opts.hint}</p>}
    </div>
  );

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-7">
        <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
          <Settings size={18} className="text-slate-600" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Settings</h1>
          <p className="text-sm text-slate-500">Configure Claude AI and Confluence integration</p>
        </div>
      </div>

      <div className="space-y-5">
        {/* Claude / Anthropic */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound size={15} className="text-blue-500" />
            <h2 className="font-semibold text-slate-800">Claude AI (Anthropic)</h2>
          </div>
          {field("API Key", "anthropicApiKey", {
            type: "password",
            placeholder: "sk-ant-...",
            hint: "Used to generate specification content. Never stored in plaintext in env.",
          })}
        </section>

        {/* Confluence */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Link2 size={15} className="text-blue-500" />
            <h2 className="font-semibold text-slate-800">Confluence</h2>
          </div>

          {field("Base URL", "confluenceBaseUrl", {
            placeholder: "https://your-org.atlassian.net",
          })}
          {field("Email", "confluenceEmail", {
            type: "email",
            placeholder: "you@yourorg.com",
          })}
          {field("API Token", "confluenceApiToken", {
            type: "password",
            placeholder: "Your Atlassian API token",
            hint: "Generate at id.atlassian.com/manage-profile/security/api-tokens",
          })}
          {field("Space Key", "confluenceSpaceKey", {
            placeholder: "DEV",
            hint: "The Confluence space where spec pages will be created.",
          })}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleTestConfluence}
              disabled={testingConfluence}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:border-slate-300 rounded-lg text-sm text-slate-700 transition-colors"
            >
              {testingConfluence ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />}
              Test Connection
            </button>
            {confluenceStatus === "ok" && (
              <span className="flex items-center gap-1.5 text-sm text-emerald-600">
                <CheckCircle2 size={14} /> Connected
              </span>
            )}
            {confluenceStatus === "fail" && (
              <span className="flex items-center gap-1.5 text-sm text-red-600">
                <XCircle size={14} /> Connection failed — check credentials
              </span>
            )}
          </div>
        </section>

        {/* Notifications */}
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Bell size={15} className="text-blue-500" />
            <h2 className="font-semibold text-slate-800">Handoff Notifications</h2>
          </div>
          {field("Microsoft Teams Webhook URL", "teamsWebhookUrl", {
            placeholder: "https://your-org.webhook.office.com/webhookb2/...",
            hint: "When a step is completed, an Adaptive Card is posted to this Teams channel. Create via Workflows → Post to a channel when a webhook request is received.",
          })}
        </section>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {saved ? "Saved!" : saving ? "Saving…" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
