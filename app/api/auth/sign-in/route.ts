import { NextRequest, NextResponse } from "next/server";
import { AuthResponse, getAuthConfig } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;

    const email = body?.email?.trim().toLowerCase() || "";
    const password = body?.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const { authUrl, publishableKey } = getAuthConfig();

    const authRes = await fetch(`${authUrl}/sign-in/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": publishableKey,
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const authData = (await authRes.json().catch(() => null)) as
      | (AuthResponse & { message?: string; error?: string })
      | null;

    if (!authRes.ok || !authData?.token) {
      const errorMessage =
        authData?.message || authData?.error || "Invalid email or password.";
      return NextResponse.json(
        { error: errorMessage },
        { status: authRes.status >= 400 ? authRes.status : 401 }
      );
    }

    const response = NextResponse.json({ user: authData.user });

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
      { error: err instanceof Error ? err.message : "Sign-in failed." },
      { status: 500 }
    );
  }
}
