// /api/market/bse-most-active

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const data = await getindianapi("/BSE_most_active");

    return NextResponse.json(data);
  } catch (error) {
    console.log(`BSE-most-active api error: ${error.message}`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
