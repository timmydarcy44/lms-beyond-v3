import { NextResponse } from "next/server";

/** Kill-switch P0 : plus aucune suppression de compte par cette route. */
export async function POST() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function GET() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
