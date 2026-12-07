import { NextRequest, NextResponse } from "next/server";
import {
  getAuthConfig,
  getCloudHikeSession,
  syncUserToStrapi,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("ch_auth_token")?.value;
  if (!token) {
    return NextResponse.json({ user: null });
  }

  try {
    const user = await getCloudHikeSession(token);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      token?: string;
    } | null;
    const token = body?.token?.trim();

    if (!token) {
      return NextResponse.json({ error: "Missing session token." }, { status: 400 });
    }

    const user = await getCloudHikeSession(token);
    if (!user) {
      return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
    }

    const strapiResult = await syncUserToStrapi({
      email: user.email,
      name: user.name,
    });
    if (!strapiResult.ok) {
      console.error("Failed to sync OAuth user to Strapi CMS:", strapiResult.error);
    }

    const response = NextResponse.json({ user });
    response.cookies.set("ch_auth_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Session verification failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get("ch_auth_token")?.value;

  if (token) {
    try {
      const { authUrl, publishableKey } = getAuthConfig();
      await fetch(`${authUrl}/sign-out`, {
        method: "POST",
        headers: {
          "x-api-key": publishableKey,
          authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });
    } catch {
      // Ignore upstream sign-out errors and clear local cookie
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete("ch_auth_token");
  return response;
}
