import { NextRequest, NextResponse } from "next/server";
import { getCloudHikeSession } from "@/lib/auth";
import {
  createAgentInStrapi,
  getAgentsFromStrapi,
  type CreateAgentInput,
} from "@/lib/strapi-agents";

async function requireUser(request: NextRequest) {
  const token = request.cookies.get("ch_auth_token")?.value;
  if (!token) return null;
  const user = await getCloudHikeSession(token).catch(() => null);
  return user?.email ? user : null;
}

export async function GET(request: NextRequest) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await getAgentsFromStrapi();
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, collectionMissing: Boolean(result.collectionMissing) },
      { status: result.status }
    );
  }

  return NextResponse.json({ agents: result.data });
}

export async function POST(request: NextRequest) {
  const user = await requireUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid agent payload." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Agent name is required." }, { status: 400 });
  }

  const role =
    typeof body.role === "string" && body.role.trim()
      ? body.role.trim()
      : "Custom Agent";

  const input: CreateAgentInput = {
    name,
    role,
    instructions:
      typeof body.instructions === "string" && body.instructions.trim()
        ? body.instructions.trim()
        : null,
    status: typeof body.status === "string" ? body.status : "idle",
    progress: typeof body.progress === "number" ? body.progress : 0,
    currentTask:
      typeof body.currentTask === "string" && body.currentTask.trim()
        ? body.currentTask.trim()
        : null,
    style: typeof body.style === "string" ? body.style : "empire",
    theme: typeof body.theme === "string" ? body.theme : "lavender",
    tint: typeof body.tint === "string" ? body.tint : "warm",
    icon: typeof body.icon === "string" ? body.icon : "sparkle",
    height: typeof body.height === "number" ? body.height : 2,
    spire: typeof body.spire === "boolean" ? body.spire : false,
    trees: typeof body.trees === "boolean" ? body.trees : true,
    posX: typeof body.posX === "number" ? body.posX : 0,
    posY: typeof body.posY === "number" ? body.posY : 0,
  };

  const created = await createAgentInStrapi(input);
  if (!created.ok) {
    return NextResponse.json(
      { error: created.error },
      { status: created.status >= 400 ? created.status : 500 }
    );
  }

  return NextResponse.json({ agent: created.data }, { status: 201 });
}
