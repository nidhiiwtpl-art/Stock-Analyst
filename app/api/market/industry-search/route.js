// /api/industry-search

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    let { searchParams } = new URL(req.url);
    let query = String(searchParams.get("query").trim());
    console.log(query);
    
    const data = await getindianapi("/industry_search", {query});

    return NextResponse.json(data);
  } catch (error) {
    console.log(`Industry search api error: ${error.message}`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
