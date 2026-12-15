import { NextResponse } from "next/server";

/** Kill-switch P0 : priceId client désactivé. */
export async function POST() {
  return NextResponse.json(
    { error: "Checkout temporairement indisponible" },
    { status: 503 },
  );
}
