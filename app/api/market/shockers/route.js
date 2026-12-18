// GET /price_shockers

//anomaly detection
// This endpoint identifies stocks whose prices have deviated significantly from their average prices.

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

// /api/market/price_shockers

export async function GET() {
  try {
    const data = await getindianapi("/price_shockers");
    return NextResponse.json(data);
  } catch (error) {
    console.log(`Shockers api error : ${error.message}`);

    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
