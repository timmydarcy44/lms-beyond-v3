import { NextResponse } from "next/server";

/** Kill-switch P0 : plus aucun changement de mot de passe par cette route. */
export async function POST() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function GET() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
