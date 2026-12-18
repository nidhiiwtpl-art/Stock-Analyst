// /api/market/nse-most-active

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const data = await getindianapi("/NSE_most_active");

    return NextResponse.json(data);
  } catch (error) {
        console.log(`NSE-most-active api error: ${error.message}`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
