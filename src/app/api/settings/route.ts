import { NextResponse } from "next/server";
import { getSettings, saveSettings } from "@/lib/storage";
import { testConfluenceConnection } from "@/lib/confluence";

export async function GET() {
  const settings = getSettings();
  // Redact secrets from response — UI only needs to know if they're set
  return NextResponse.json({
    ...settings,
    anthropicApiKey: settings.anthropicApiKey ? "***" : "",
    confluenceApiToken: settings.confluenceApiToken ? "***" : "",
  });
}

export async function POST(req: Request) {
  const body = await req.json();
  const current = getSettings();

  const updated = {
    ...current,
    ...body,
    // Don't overwrite secrets with redacted placeholder
    anthropicApiKey:
      body.anthropicApiKey && body.anthropicApiKey !== "***"
        ? body.anthropicApiKey
        : current.anthropicApiKey,
    confluenceApiToken:
      body.confluenceApiToken && body.confluenceApiToken !== "***"
        ? body.confluenceApiToken
        : current.confluenceApiToken,
  };

  saveSettings(updated);
  return NextResponse.json({ ok: true });
}

export async function PUT(req: Request) {
  const { action } = await req.json();
  if (action === "test-confluence") {
    const settings = getSettings();
    const ok = await testConfluenceConnection(settings);
    return NextResponse.json({ ok });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
