import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const dest = new URL("/api/pulse/mail-answer", request.url);
  dest.search = request.nextUrl.search;
  return NextResponse.redirect(dest);
}
