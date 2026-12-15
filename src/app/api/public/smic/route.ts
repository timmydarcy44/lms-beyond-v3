import { NextResponse } from "next/server";
import { fetchOfficialSmic } from "@/lib/alternance/smic";

export const revalidate = 86_400;

export async function GET() {
  const smic = await fetchOfficialSmic();
  return NextResponse.json(smic, {
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
