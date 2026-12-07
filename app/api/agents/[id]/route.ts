import { NextRequest, NextResponse } from "next/server";
import { getCloudHikeSession } from "@/lib/auth";
import {
  deleteAgentInStrapi,
  updateAgentInStrapi,
  type CreateAgentInput,
} from "@/lib/strapi-agents";

async function requireUser(request: NextRequest) {
  const token = request.cookies.get("ch_auth_token")?.value;
  if (!token) return null;
  const user = await getCloudHikeSession(token).catch(() => null);
  return user?.email ? user : null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const patch: Partial<CreateAgentInput> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    patch.name = body.name.trim();
  }
  if (typeof body.role === "string" && body.role.trim()) {
    patch.role = body.role.trim();
  }
  if (body.instructions === null || typeof body.instructions === "string") {
    patch.instructions = body.instructions;
  }
  if (typeof body.status === "string") patch.status = body.status;
  if (typeof body.progress === "number") patch.progress = body.progress;
  if (body.currentTask === null || typeof body.currentTask === "string") {
    patch.currentTask = body.currentTask;
  }
  if (typeof body.style === "string") patch.style = body.style;
  if (typeof body.theme === "string") patch.theme = body.theme;
  if (typeof body.tint === "string") patch.tint = body.tint;
  if (typeof body.icon === "string") patch.icon = body.icon;
  if (typeof body.height === "number") patch.height = body.height;
  if (typeof body.spire === "boolean") patch.spire = body.spire;
  if (typeof body.trees === "boolean") patch.trees = body.trees;
  if (typeof body.posX === "number") patch.posX = body.posX;
  if (typeof body.posY === "number") patch.posY = body.posY;

  const updated = await updateAgentInStrapi(id, patch);
  if (!updated.ok) {
    return NextResponse.json(
      { error: updated.error },
      { status: updated.status >= 400 ? updated.status : 500 }
    );
  }

  return NextResponse.json({ agent: updated.data });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deleteAgentInStrapi(id);
  if (!deleted.ok) {
    return NextResponse.json(
      { error: deleted.error },
      { status: deleted.status >= 400 ? deleted.status : 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
