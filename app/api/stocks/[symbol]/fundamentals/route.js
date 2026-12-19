//GET /historical_stats?stock_name=TATAMOTORS&stats=quarter_results

///historical_stats — Historical financial performance
// Core endpoint


import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

export async function GET(req, context) {
  try {
    const { symbol } = await context.params;

    const stock_name = String(symbol).trim().toUpperCase();

    if (!stock_name) {
      return NextResponse.json(
        { error: "Stock symbol is required" },
        { status: 400 }
      );
    }

    console.log(`stock_name: ${stock_name}`);

    const { searchParams } = new URL(req.url);

    const stats = searchParams.get("stats")?.trim();

    const allowedStats = [
      "quarter_results",
      "yoy_results",
      "balancesheet",
      "cashflow",
      "ratios",
      "shareholding_pattern_quarterly",
      "shareholding_pattern_yearly",
    ];

    if (!stats || !allowedStats.includes(stats)) {
      return NextResponse.json(
        {
          error: `Invalid stats parameter. Choose from: ${allowedStats.join(", ")}`,
        },
        { status: 400 }
      );
    }

    // Fetch the requested fundamental category.
    const data = await getindianapi("/historical_stats", {
      stock_name,
      stats,
    });

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Invalid fundamental data received from API");
    }

    return NextResponse.json({
      symbol: stock_name,
      stats,
      data,
    });

  } catch (error) {
    console.error(`Fundamental API error: ${error.message}`);

    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
