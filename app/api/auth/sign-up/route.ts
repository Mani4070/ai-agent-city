import { NextRequest, NextResponse } from "next/server";
import { AuthResponse, getAuthConfig, syncUserToStrapi } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      name?: string;
      email?: string;
      password?: string;
    } | null;

    const name = body?.name?.trim() || "";
    const email = body?.email?.trim().toLowerCase() || "";
    const password = body?.password || "";

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    const { authUrl, publishableKey } = getAuthConfig();

    const authRes = await fetch(`${authUrl}/sign-up/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": publishableKey,
      },
      body: JSON.stringify({ name, email, password }),
      cache: "no-store",
    });

    const authData = (await authRes.json().catch(() => null)) as
      | (AuthResponse & { message?: string; error?: string })
      | null;

    if (!authRes.ok || !authData?.token) {
      const errorMessage =
        authData?.message || authData?.error || "Unable to create account.";
      return NextResponse.json(
        { error: errorMessage },
        { status: authRes.status >= 400 ? authRes.status : 400 }
      );
    }

    const strapiResult = await syncUserToStrapi({
      email: authData.user?.email || email,
      name: authData.user?.name || name,
      password,
    });

    if (!strapiResult.ok) {
      console.error("Failed to sync new user to Strapi CMS:", strapiResult.error);
    }

    const response = NextResponse.json({
      user: authData.user,
      strapiSynced: strapiResult.ok,
    });

    response.cookies.set("ch_auth_token", authData.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-up failed." },
      { status: 500 }
    );
  }
}
