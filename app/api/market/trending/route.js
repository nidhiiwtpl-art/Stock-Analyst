//GET /trending

//Market direction and momentum
// Provides top gainers and top losers.
//

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

// /api/market/trending

export async function GET() {
  try {
    const data = await getindianapi("/trending");
    return NextResponse.json(data);
  } catch (error) {
    console.log(`Trending API error: ${error.message}`);
    return NextResponse.json({ error: error.message });
  }
}
