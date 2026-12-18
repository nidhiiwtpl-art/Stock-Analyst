//GET /historical_stats?stock_name=TATAMOTORS&stats=quarter_results


///historical_stats — Historical financial performance
// Core endpoint

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

///api/stocks/[symbol]/fundamentals?stock_name=XYZ&stats=ABC

export async function GET(req, context) {
  try {
    let { symbol } = await context.params;
    let stock_name = String(symbol).trim().toUpperCase();
    console.log(`stock_name: ${stock_name}`);

    const { searchParams } = new URL(req.url);
    const stats = String(searchParams.get("stats")).trim();
    const allowedStats = [
      "quarter_results",
      "yoy_results",
      "balancesheet",
      "cashflow",
      "ratios",
      "shareholding_pattern_quarterly",
      "shareholding_pattern_yearly",
    ];

    if (!allowedStats.includes(stats)) {
      return NextResponse.json(
        { error: `Stat parameter provided in the query is not valid, please choose from : ${allowedStats}` },
        { status: 400 },
      );
    }

    const data = await getindianapi("/historical_stats", { stock_name, stats });
    console.log(`getindianapi data: ${data}`);

    return NextResponse.json(data);
  } catch (error) {
    console.log(`Fundamental API error: ${error.message}`);

    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
