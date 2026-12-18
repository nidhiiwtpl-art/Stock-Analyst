// GET /historical_data?stock_name=TATAMOTORS&period=1yr&filter=price

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  try {
    const { searchParams } = new URL(req.url);
    const { symbol } = await context.params;
    console.log(`Symbol: ${symbol}`);

    if (!symbol) {
      return NextResponse.json(
        { error: "symbol name required for history" },
        { status: 400 },
      );
    }

    const params = {};
    for (const [key, value] of searchParams) {
      console.log(key, ":", value);
      params[key] = value;
    }
    params.stock_name = String(symbol).toUpperCase();

    const data = await getindianapi("/historical_data", params);

    return NextResponse.json({ data: data });
  } catch (error) {
    console.log(`history api error: ${error.message}`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
