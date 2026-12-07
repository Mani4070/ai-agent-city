import crypto from "node:crypto";

const DEFAULT_STRAPI_URL = "http://localhost:1337";

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export function getAuthConfig() {
  const authUrl = process.env.AUTH_URL?.replace(/\/+$/, "");
  const publishableKey = process.env.AUTH_PUBLISHABLE_KEY;

  if (!authUrl || !publishableKey) {
    throw new Error("CloudHike Auth environment variables (AUTH_URL, AUTH_PUBLISHABLE_KEY) are not configured.");
  }

  return { authUrl, publishableKey };
}

export function getStrapiUrl() {
  return (process.env.STRAPI_URL || DEFAULT_STRAPI_URL).replace(/\/+$/, "");
}

function toStrapiUsername(name: string | undefined | null, email: string): string {
  const base = (name || email.split("@")[0] || "user")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "")
    .slice(0, 24);
  if (base.length >= 3) {
    return base;
  }
  return `user_${crypto.randomBytes(3).toString("hex")}`;
}

export async function syncUserToStrapi(params: {
  email: string;
  name?: string | null;
  password?: string;
}): Promise<{ ok: boolean; alreadyExists?: boolean; error?: string }> {
  const strapiUrl = getStrapiUrl();
  const strapiToken = process.env.STRAPI_API_TOKEN;
  const username = toStrapiUsername(params.name, params.email);
  const password = params.password || `${crypto.randomBytes(24).toString("hex")}A1!`;

  try {
    if (strapiToken) {
      const existingRes = await fetch(
        `${strapiUrl}/api/users?filters[email][$eq]=${encodeURIComponent(params.email)}`,
        {
          headers: { Authorization: `Bearer ${strapiToken}` },
          cache: "no-store",
        }
      );

      if (existingRes.ok) {
        const existing = (await existingRes.json()) as unknown[];
        if (Array.isArray(existing) && existing.length > 0) {
          return { ok: true, alreadyExists: true };
        }
      }
    }

    const res = await fetch(`${strapiUrl}/api/auth/local/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username,
        email: params.email,
        password,
      }),
      cache: "no-store",
    });

    if (res.ok) {
      return { ok: true };
    }

    const errData = (await res.json().catch(() => null)) as {
      error?: { message?: string };
      message?: string;
    } | null;
    const message = errData?.error?.message || errData?.message || `Strapi returned ${res.status}`;

    if (/already taken|already exists/i.test(message)) {
      // Retry once with a unique username suffix in case only username collided
      const retryRes = await fetch(`${strapiUrl}/api/auth/local/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: `${username}_${crypto.randomBytes(2).toString("hex")}`,
          email: params.email,
          password,
        }),
        cache: "no-store",
      });

      if (retryRes.ok) {
        return { ok: true };
      }
      return { ok: true, alreadyExists: true };
    }

    return { ok: false, error: message };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to connect to Strapi CMS",
    };
  }
}

export async function getCloudHikeSession(token: string): Promise<AuthUser | null> {
  const { authUrl, publishableKey } = getAuthConfig();

  const res = await fetch(`${authUrl}/get-session`, {
    method: "GET",
    headers: {
      "x-api-key": publishableKey,
      authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json().catch(() => null)) as { user?: AuthUser } | AuthUser | null;
  if (!data) {
    return null;
  }

  if ("user" in data && data.user) {
    return data.user;
  }

  if ("email" in data && data.email) {
    return data;
  }

  return null;
}
