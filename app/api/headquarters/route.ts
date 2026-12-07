import { NextRequest, NextResponse } from "next/server";
import { getCloudHikeSession } from "@/lib/auth";
import {
  createHeadquartersInStrapi,
  getUserHeadquartersFromStrapi,
  validateHeadquartersInput,
} from "@/lib/strapi-headquarters";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("ch_auth_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const user = await getCloudHikeSession(token).catch(() => null);
  if (!user?.email) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await getUserHeadquartersFromStrapi(user.email);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        collectionMissing: Boolean(result.collectionMissing),
      },
      { status: result.status }
    );
  }

  return NextResponse.json({ headquarters: result.data });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("ch_auth_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const user = await getCloudHikeSession(token).catch(() => null);
  if (!user?.email) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const validated = validateHeadquartersInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const existing = await getUserHeadquartersFromStrapi(user.email);
  if (existing.ok && existing.data) {
    return NextResponse.json({
      headquarters: existing.data,
      alreadyExists: true,
    });
  }

  if (!existing.ok && existing.collectionMissing) {
    return NextResponse.json(
      {
        error: existing.error,
        collectionMissing: true,
      },
      { status: 503 }
    );
  }

  const created = await createHeadquartersInStrapi({
    ...validated.data,
    ownerEmail: user.email,
    ownerName: user.name,
  });

  if (!created.ok) {
    return NextResponse.json(
      {
        error: created.error,
        collectionMissing: Boolean(created.collectionMissing),
      },
      { status: created.status >= 400 ? created.status : 500 }
    );
  }

  return NextResponse.json({ headquarters: created.data }, { status: 201 });
}
