import { NextRequest, NextResponse } from "next/server";
import { getAuthConfig } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { authUrl } = getAuthConfig();
    const origin = request.nextUrl.origin;
    const callbackUrl = `${origin}/auth/callback`;
    const target = `${authUrl}/social/google?to=${encodeURIComponent(callbackUrl)}`;

    return NextResponse.redirect(target);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Google sign-in unavailable." },
      { status: 500 }
    );
  }
}
