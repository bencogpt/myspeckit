import { WorkItem, Settings } from "./types";
import { getStep } from "./workflow";

interface ConfluencePage {
  id: string;
  title: string;
  _links: { webui: string };
}

function headers(settings: Settings) {
  const token = Buffer.from(
    `${settings.confluenceEmail}:${settings.confluenceApiToken}`
  ).toString("base64");
  return {
    Authorization: `Basic ${token}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

function markdownToConfluenceStorage(markdown: string): string {
  const html = markdown
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/^- \[ \] (.+)$/gm, "<ac:task><ac:task-body>$1</ac:task-body></ac:task>")
    .replace(/^- \[x\] (.+)$/gm, "<ac:task><ac:task-status>complete</ac:task-status><ac:task-body>$1</ac:task-body></ac:task>")
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)+/g, "<ul>$&</ul>")
    .replace(/^\d+\. (.+)$/gm, "<li>$1</li>")
    .replace(/^---$/gm, "<hr/>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br/>");
  return `<p>${html}</p>`;
}

export async function syncStepToConfluence(
  item: WorkItem,
  stepId: string,
  settings: Settings,
  confluenceParentId?: string
): Promise<string> {
  const stepDef = getStep(item.type, stepId);
  const step = item.steps[stepId];
  if (!step?.content) throw new Error("No content to sync");

  const base = settings.confluenceBaseUrl.replace(/\/$/, "");
  const pageTitle = `[SpecKit] ${item.name} — ${stepDef?.label ?? stepId}`;
  const body = markdownToConfluenceStorage(step.content);

  const searchRes = await fetch(
    `${base}/wiki/rest/api/content?title=${encodeURIComponent(pageTitle)}&spaceKey=${settings.confluenceSpaceKey}&expand=version`,
    { headers: headers(settings) }
  );
  if (!searchRes.ok) {
    throw new Error(`Confluence search failed: ${searchRes.statusText}`);
  }
  const searchData = await searchRes.json();
  const existing = searchData.results?.[0] as (ConfluencePage & { version: { number: number } }) | undefined;

  let pageId: string;

  if (existing) {
    const updateRes = await fetch(`${base}/wiki/rest/api/content/${existing.id}`, {
      method: "PUT",
      headers: headers(settings),
      body: JSON.stringify({
        version: { number: existing.version.number + 1 },
        title: pageTitle,
        type: "page",
        body: { storage: { value: body, representation: "storage" } },
      }),
    });
    if (!updateRes.ok) {
      const err = await updateRes.text();
      throw new Error(`Confluence update failed: ${err}`);
    }
    const page = (await updateRes.json()) as ConfluencePage;
    pageId = page.id;
  } else {
    const createBody: Record<string, unknown> = {
      type: "page",
      title: pageTitle,
      space: { key: settings.confluenceSpaceKey },
      body: { storage: { value: body, representation: "storage" } },
    };
    if (confluenceParentId) {
      createBody.ancestors = [{ id: confluenceParentId }];
    }
    const createRes = await fetch(`${base}/wiki/rest/api/content`, {
      method: "POST",
      headers: headers(settings),
      body: JSON.stringify(createBody),
    });
    if (!createRes.ok) {
      const err = await createRes.text();
      throw new Error(`Confluence create failed: ${err}`);
    }
    const page = (await createRes.json()) as ConfluencePage;
    pageId = page.id;
  }

  return pageId;
}

export async function testConfluenceConnection(settings: Settings): Promise<boolean> {
  try {
    const base = settings.confluenceBaseUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/wiki/rest/api/space/${settings.confluenceSpaceKey}`, {
      headers: headers(settings),
    });
    return res.ok;
  } catch {
    return false;
  }
}
