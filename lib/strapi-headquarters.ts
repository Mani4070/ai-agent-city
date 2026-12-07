import {
  buildingIcons,
  headquartersStyles,
  headquartersThemes,
  headquartersTints,
  HEADQUARTERS_ID,
  type HeadquartersSpec,
} from "@/components/agent-city";
import { getStrapiUrl } from "@/lib/auth";

export type HeadquartersStyle = (typeof headquartersStyles)[number];
export type HeadquartersTheme = (typeof headquartersThemes)[number];
export type HeadquartersTint = (typeof headquartersTints)[number];
export type HeadquartersIcon = (typeof buildingIcons)[number];
export type HeadquartersHeight = 1 | 2 | 3 | 4 | 5;

export interface CreateHeadquartersInput {
  name: string;
  style: HeadquartersStyle;
  theme: HeadquartersTheme;
  height: HeadquartersHeight;
  tint: HeadquartersTint;
  icon: HeadquartersIcon;
  spire: boolean;
  trees: boolean;
}

export interface StrapiHeadquartersRecord extends CreateHeadquartersInput {
  id: string;
  documentId?: string;
  ownerEmail: string;
  ownerName?: string | null;
  posX: number;
  posY: number;
  createdAt?: string;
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

function normalizeHeight(value: unknown): HeadquartersHeight {
  const num = Number(value);
  if (num === 1 || num === 2 || num === 3 || num === 4 || num === 5) {
    return num;
  }
  return 2;
}

function normalizeStrapiEntry(raw: unknown): StrapiHeadquartersRecord | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const obj = raw as Record<string, unknown>;
  const attrs =
    obj.attributes && typeof obj.attributes === "object"
      ? (obj.attributes as Record<string, unknown>)
      : obj;

  const ownerEmail = typeof attrs.ownerEmail === "string" ? attrs.ownerEmail : "";
  const name = typeof attrs.name === "string" ? attrs.name : "";
  if (!ownerEmail || !name) {
    return null;
  }

  return {
    id: String(obj.id ?? obj.documentId ?? HEADQUARTERS_ID),
    documentId: typeof obj.documentId === "string" ? obj.documentId : undefined,
    name,
    style: isOneOf(headquartersStyles, attrs.style) ? attrs.style : "empire",
    theme: isOneOf(headquartersThemes, attrs.theme) ? attrs.theme : "gold",
    height: normalizeHeight(attrs.height),
    tint: isOneOf(headquartersTints, attrs.tint) ? attrs.tint : "warm",
    icon: isOneOf(buildingIcons, attrs.icon) ? attrs.icon : "sparkle",
    spire: typeof attrs.spire === "boolean" ? attrs.spire : true,
    trees: typeof attrs.trees === "boolean" ? attrs.trees : true,
    ownerEmail,
    ownerName: typeof attrs.ownerName === "string" ? attrs.ownerName : null,
    posX: typeof attrs.posX === "number" ? attrs.posX : 290,
    posY: typeof attrs.posY === "number" ? attrs.posY : 290,
    createdAt: typeof attrs.createdAt === "string" ? attrs.createdAt : undefined,
  };
}

export function validateHeadquartersInput(
  payload: unknown
): { ok: true; data: CreateHeadquartersInput } | { ok: false; error: string } {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Invalid headquarters payload." };
  }

  const body = payload as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!name) {
    return { ok: false, error: "Headquarters name is required." };
  }
  if (name.length > 32) {
    return {
      ok: false,
      error: "Headquarters name must be 32 characters or fewer.",
    };
  }
  if (!isOneOf(headquartersStyles, body.style)) {
    return { ok: false, error: "Invalid headquarters design style." };
  }
  if (!isOneOf(headquartersThemes, body.theme)) {
    return { ok: false, error: "Invalid headquarters color theme." };
  }
  if (!isOneOf(headquartersTints, body.tint)) {
    return { ok: false, error: "Invalid headquarters glass tint." };
  }
  if (!isOneOf(buildingIcons, body.icon)) {
    return { ok: false, error: "Invalid headquarters icon." };
  }

  const heightNum = Number(body.height);
  if (![1, 2, 3, 4, 5].includes(heightNum)) {
    return { ok: false, error: "Invalid headquarters height." };
  }

  return {
    ok: true,
    data: {
      name,
      style: body.style,
      theme: body.theme,
      height: heightNum as HeadquartersHeight,
      tint: body.tint,
      icon: body.icon,
      spire: typeof body.spire === "boolean" ? body.spire : true,
      trees: typeof body.trees === "boolean" ? body.trees : true,
    },
  };
}

export function toHeadquartersSpec(
  record: StrapiHeadquartersRecord
): HeadquartersSpec {
  return {
    id: HEADQUARTERS_ID,
    name: record.name,
    type: "skyscraper",
    x: record.posX,
    y: record.posY,
    style: record.style,
    theme: record.theme,
    height: record.height,
    tint: record.tint,
    icon: record.icon,
    spire: record.spire,
    trees: record.trees,
  };
}

export async function getUserHeadquartersListFromStrapi(
  ownerEmail: string
): Promise<StrapiResult<StrapiHeadquartersRecord[]>> {
  const strapiUrl = getStrapiUrl();
  const normalizedEmail = ownerEmail.trim().toLowerCase();

  try {
    const url = `${strapiUrl}/api/headquarters?filters[ownerEmail][$eq]=${encodeURIComponent(
      normalizedEmail
    )}&pagination[pageSize]=50`;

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
        error:
          "The 'headquarters' collection does not exist in Strapi CMS yet.",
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
      .map(normalizeStrapiEntry)
      .filter((entry): entry is StrapiHeadquartersRecord => entry !== null);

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

export async function getUserHeadquartersFromStrapi(
  ownerEmail: string
): Promise<StrapiResult<StrapiHeadquartersRecord | null>> {
  const strapiUrl = getStrapiUrl();
  const normalizedEmail = ownerEmail.trim().toLowerCase();

  try {
    const url = `${strapiUrl}/api/headquarters?filters[ownerEmail][$eq]=${encodeURIComponent(
      normalizedEmail
    )}&pagination[pageSize]=1`;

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
        error:
          "The 'headquarters' collection does not exist in Strapi CMS yet.",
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

    const first = entries.length > 0 ? normalizeStrapiEntry(entries[0]) : null;
    return { ok: true, data: first };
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

export async function createHeadquartersInStrapi(
  input: CreateHeadquartersInput & {
    ownerEmail: string;
    ownerName?: string | null;
  }
): Promise<StrapiResult<StrapiHeadquartersRecord>> {
  const strapiUrl = getStrapiUrl();
  const normalizedEmail = input.ownerEmail.trim().toLowerCase();

  try {
    const res = await fetch(`${strapiUrl}/api/headquarters`, {
      method: "POST",
      headers: getStrapiHeaders(),
      body: JSON.stringify({
        data: {
          name: input.name,
          style: input.style,
          theme: input.theme,
          height: input.height,
          tint: input.tint,
          icon: input.icon,
          spire: input.spire,
          trees: input.trees,
          ownerEmail: normalizedEmail,
          ownerName: input.ownerName || null,
          posX: 290,
          posY: 290,
        },
      }),
      cache: "no-store",
    });

    if (res.status === 404) {
      return {
        ok: false,
        status: 404,
        collectionMissing: true,
        error:
          "The 'headquarters' collection does not exist in Strapi CMS yet. Please create it in Strapi Content-Type Builder.",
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
          `Failed to save headquarters to Strapi CMS (${res.status}).`,
      };
    }

    const json = (await res.json().catch(() => null)) as {
      data?: unknown;
    } | null;
    const record = normalizeStrapiEntry(json?.data);
    if (!record) {
      return {
        ok: false,
        status: 502,
        error: "Strapi CMS returned an unexpected headquarters response.",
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
