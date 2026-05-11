import { NextResponse } from "next/server";

interface AutosavePayload {
  html?: unknown;
}

const autosaveStore = new Map<string, { html: string; savedAt: string }>();

function keyFor(projectId: string, contentId: string) {
  return `${projectId}:${contentId}`;
}

export async function PATCH(
  request: Request,
  context: { params: { projectId: string; contentId: string } }
) {
  const body = (await request.json().catch(() => ({}))) as AutosavePayload;
  const html = typeof body.html === "string" ? body.html : "";

  if (!html.trim()) {
    return NextResponse.json(
      { ok: false, error: "html is required" },
      { status: 400 }
    );
  }

  const savedAt = new Date().toISOString();
  autosaveStore.set(keyFor(context.params.projectId, context.params.contentId), {
    html,
    savedAt,
  });

  return NextResponse.json({
    ok: true,
    projectId: context.params.projectId,
    contentId: context.params.contentId,
    savedAt,
  });
}

export async function GET(
  _request: Request,
  context: { params: { projectId: string; contentId: string } }
) {
  const saved = autosaveStore.get(
    keyFor(context.params.projectId, context.params.contentId)
  );

  if (!saved) {
    return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, ...saved });
}
