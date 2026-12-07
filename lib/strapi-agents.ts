import {
  buildingIcons,
  buildingThemes,
  nextOfficePosition,
  type Agent,
  type AgentOffice,
  type AgentStatus,
  type CityBuilding,
  type CityConfig,
} from "@/components/agent-city";
import { getStrapiUrl } from "@/lib/auth";

export interface StrapiAgentRecord {
  id: string;
  documentId: string;
  name: string;
  role: string;
  instructions: string | null;
  status: string;
  progress: number;
  currentTask: string | null;
  style: string;
  theme: string;
  tint: string;
  icon: string;
  height: number;
  spire: boolean;
  trees: boolean;
  posX: number;
  posY: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAgentInput {
  name: string;
  role: string;
  instructions?: string | null;
  status?: string;
  progress?: number;
  currentTask?: string | null;
  style?: string;
  theme?: string;
  tint?: string;
  icon?: string;
  height?: number;
  spire?: boolean;
  trees?: boolean;
  posX?: number;
  posY?: number;
}

type StrapiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number; collectionMissing?: boolean };

function getStrapiHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = process.env.STRAPI_API_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function isOneOf<T extends readonly string[]>(
  values: T,
  value: unknown
): value is T[number] {
  return typeof value === "string" && (values as readonly string[]).includes(value);
}

function normalizeStrapiAgent(raw: unknown): StrapiAgentRecord | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const attrs =
    obj.attributes && typeof obj.attributes === "object"
      ? (obj.attributes as Record<string, unknown>)
      : obj;

  const name = typeof attrs.name === "string" ? attrs.name.trim() : "";
  if (!name) {
    return null;
  }

  const id = String(obj.id ?? obj.documentId ?? name);
  const documentId =
    typeof obj.documentId === "string" && obj.documentId
      ? obj.documentId
      : id;

  return {
    id,
    documentId,
    name,
    role: typeof attrs.role === "string" && attrs.role.trim() ? attrs.role.trim() : "Custom Agent",
    instructions: typeof attrs.instructions === "string" ? attrs.instructions : null,
    status: typeof attrs.status === "string" ? attrs.status : "idle",
    progress: typeof attrs.progress === "number" ? Math.max(0, Math.min(100, attrs.progress)) : 0,
    currentTask: typeof attrs.currentTask === "string" ? attrs.currentTask : null,
    style: typeof attrs.style === "string" ? attrs.style : "empire",
    theme: typeof attrs.theme === "string" ? attrs.theme : "lavender",
    tint: typeof attrs.tint === "string" ? attrs.tint : "warm",
    icon: typeof attrs.icon === "string" ? attrs.icon : "sparkle",
    height: typeof attrs.height === "number" ? attrs.height : 2,
    spire: typeof attrs.spire === "boolean" ? attrs.spire : false,
    trees: typeof attrs.trees === "boolean" ? attrs.trees : true,
    posX: typeof attrs.posX === "number" ? attrs.posX : 0,
    posY: typeof attrs.posY === "number" ? attrs.posY : 0,
    createdAt: typeof attrs.createdAt === "string" ? attrs.createdAt : undefined,
    updatedAt: typeof attrs.updatedAt === "string" ? attrs.updatedAt : undefined,
  };
}

export function mapStrapiStatusToAgentStatus(status: string): AgentStatus {
  switch (status.toLowerCase()) {
    case "active":
    case "running":
    case "working":
      return "working";
    case "error":
    case "failed":
      return "error";
    case "offline":
      return "offline";
    case "idle":
    case "completed":
    default:
      return "idle";
  }
}

function mapTheme(theme: string): AgentOffice["theme"] {
  if (isOneOf(buildingThemes, theme)) {
    return theme;
  }
  if (theme === "gold") {
    return "peach";
  }
  return "lavender";
}

function mapIcon(icon: string): AgentOffice["icon"] {
  if (isOneOf(buildingIcons, icon)) {
    return icon;
  }
  return "sparkle";
}

function mapInterior(style: string, role: string, icon: string): AgentOffice["interior"] {
  const key = `${style} ${role}`.toLowerCase();
  if (key.includes("writer") || key.includes("script") || icon === "doc") return "writer";
  if (key.includes("voice") || key.includes("audio") || icon === "wave") return "voice";
  if (key.includes("video") || key.includes("editor") || icon === "play") return "editing";
  if (key.includes("media") || key.includes("gallery") || icon === "image") return "gallery";
  if (key.includes("publish") || key.includes("schedule") || icon === "rocket") return "publish";
  return "desk";
}

function mapGlass(tint: string): AgentOffice["glass"] {
  if (tint === "clear" || tint === "none") return "front";
  return "full";
}

function mapFloors(height: number): AgentOffice["floors"] {
  const clamped = Math.round(height);
  if (clamped <= 1) return 1;
  if (clamped === 2) return 2;
  if (clamped === 3) return 3;
  return 4;
}

function mapRoof(record: StrapiAgentRecord): AgentOffice["roof"] {
  const items: NonNullable<AgentOffice["roof"]> = [];
  if (record.trees) items.push("tree");
  if (record.spire) items.push("dish");
  if (record.height >= 3) items.push("units");
  if (items.length === 0) items.push("solar");
  return items;
}

export function buildCityFromStrapiAgents(
  hqBuilding: CityBuilding,
  records: StrapiAgentRecord[]
): {
  agents: Agent[];
  buildings: CityBuilding[];
  agentByBuildingId: Record<string, StrapiAgentRecord>;
} {
  const buildings: CityBuilding[] = [hqBuilding];
  const agents: Agent[] = [];
  const agentByBuildingId: Record<string, StrapiAgentRecord> = {};

  for (const record of records) {
    const buildingId = `agent-${record.documentId}`;
    const agentId = record.documentId;

    const hasValidCoords =
      Number.isFinite(record.posX) &&
      Number.isFinite(record.posY) &&
      (record.posX !== 0 || record.posY !== 0);

    const collides = (x: number, y: number) =>
      buildings.some((b) => Math.abs(b.x - x) < 220 && Math.abs(b.y - y) < 220);

    const position =
      hasValidCoords && !collides(record.posX, record.posY)
        ? { x: record.posX, y: record.posY }
        : nextOfficePosition({ buildings, links: [] } satisfies CityConfig);

    const office: AgentOffice = {
      id: buildingId,
      name: record.name,
      type: "agent",
      agentId,
      x: position.x,
      y: position.y,
      theme: mapTheme(record.theme),
      icon: mapIcon(record.icon),
      floors: mapFloors(record.height),
      glass: mapGlass(record.tint),
      interior: mapInterior(record.style, record.role, record.icon),
      roof: mapRoof(record),
      trees: record.trees,
    };

    const agent: Agent = {
      id: agentId,
      name: record.name,
      task: record.currentTask || record.instructions || record.role,
      status: mapStrapiStatusToAgentStatus(record.status),
    };

    buildings.push(office);
    agents.push(agent);
    agentByBuildingId[buildingId] = record;
  }

  return { agents, buildings, agentByBuildingId };
}

export async function getAgentsFromStrapi(): Promise<StrapiResult<StrapiAgentRecord[]>> {
  const strapiUrl = getStrapiUrl();

  try {
    const url = `${strapiUrl}/api/agents?pagination[pageSize]=100&sort=id:asc`;
    const res = await fetch(url, {
      method: "GET",
      headers: getStrapiHeaders(),
      cache: "no-store",
    });

    if (res.status === 404) {
      return {
        ok: false,
        status: 404,
        collectionMissing: true,
        error: "The 'agents' collection does not exist in Strapi CMS.",
      };
    }

    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as {
        error?: { message?: string };
        message?: string;
      } | null;
      return {
        ok: false,
        status: res.status,
        error:
          errData?.error?.message ||
          errData?.message ||
          `Strapi CMS returned ${res.status}.`,
      };
    }

    const json = (await res.json().catch(() => null)) as {
      data?: unknown;
    } | null;

    const entries = Array.isArray(json?.data)
      ? json.data
      : json?.data
        ? [json.data]
        : [];

    const records = entries
      .map(normalizeStrapiAgent)
      .filter((entry): entry is StrapiAgentRecord => entry !== null);

    return { ok: true, data: records };
  } catch (err) {
    return {
      ok: false,
      status: 503,
      error:
        err instanceof Error
          ? err.message
          : "Unable to connect to Strapi CMS.",
    };
  }
}

export async function createAgentInStrapi(
  input: CreateAgentInput
): Promise<StrapiResult<StrapiAgentRecord>> {
  const strapiUrl = getStrapiUrl();

  try {
    const res = await fetch(`${strapiUrl}/api/agents`, {
      method: "POST",
      headers: getStrapiHeaders(),
      body: JSON.stringify({
        data: {
          name: input.name,
          role: input.role,
          instructions: input.instructions ?? null,
          status: input.status ?? "idle",
          progress: input.progress ?? 0,
          currentTask: input.currentTask ?? null,
          style: input.style ?? "empire",
          theme: input.theme ?? "lavender",
          tint: input.tint ?? "warm",
          icon: input.icon ?? "sparkle",
          height: input.height ?? 2,
          spire: input.spire ?? false,
          trees: input.trees ?? true,
          posX: input.posX ?? 0,
          posY: input.posY ?? 0,
        },
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as {
        error?: { message?: string };
        message?: string;
      } | null;
      return {
        ok: false,
        status: res.status,
        error:
          errData?.error?.message ||
          errData?.message ||
          `Failed to create agent in Strapi (${res.status}).`,
      };
    }

    const json = (await res.json().catch(() => null)) as {
      data?: unknown;
    } | null;
    const record = normalizeStrapiAgent(json?.data);
    if (!record) {
      return {
        ok: false,
        status: 502,
        error: "Invalid agent response returned by Strapi CMS.",
      };
    }

    return { ok: true, data: record };
  } catch (err) {
    return {
      ok: false,
      status: 503,
      error:
        err instanceof Error
          ? err.message
          : "Unable to connect to Strapi CMS.",
    };
  }
}

export async function updateAgentInStrapi(
  documentId: string,
  patch: Partial<CreateAgentInput>
): Promise<StrapiResult<StrapiAgentRecord>> {
  const strapiUrl = getStrapiUrl();

  try {
    const res = await fetch(
      `${strapiUrl}/api/agents/${encodeURIComponent(documentId)}`,
      {
        method: "PUT",
        headers: getStrapiHeaders(),
        body: JSON.stringify({ data: patch }),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as {
        error?: { message?: string };
        message?: string;
      } | null;
      return {
        ok: false,
        status: res.status,
        error:
          errData?.error?.message ||
          errData?.message ||
          `Failed to update agent in Strapi (${res.status}).`,
      };
    }

    const json = (await res.json().catch(() => null)) as {
      data?: unknown;
    } | null;
    const record = normalizeStrapiAgent(json?.data);
    if (!record) {
      return {
        ok: false,
        status: 502,
        error: "Invalid agent response returned by Strapi CMS.",
      };
    }

    return { ok: true, data: record };
  } catch (err) {
    return {
      ok: false,
      status: 503,
      error:
        err instanceof Error
          ? err.message
          : "Unable to connect to Strapi CMS.",
    };
  }
}

export async function deleteAgentInStrapi(
  documentId: string
): Promise<StrapiResult<{ deleted: true }>> {
  const strapiUrl = getStrapiUrl();

  try {
    const res = await fetch(
      `${strapiUrl}/api/agents/${encodeURIComponent(documentId)}`,
      {
        method: "DELETE",
        headers: getStrapiHeaders(),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as {
        error?: { message?: string };
        message?: string;
      } | null;
      return {
        ok: false,
        status: res.status,
        error:
          errData?.error?.message ||
          errData?.message ||
          `Failed to delete agent in Strapi (${res.status}).`,
      };
    }

    return { ok: true, data: { deleted: true } };
  } catch (err) {
    return {
      ok: false,
      status: 503,
      error:
        err instanceof Error
          ? err.message
          : "Unable to connect to Strapi CMS.",
    };
  }
}
