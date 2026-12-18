// GET /historical_data?stock_name=TATAMOTORS&period=1yr&filter=price
// /api/stocks/[symbol]/history?period=1yr&filter=price

///historical_data — Historical stock performance
// Core endpoint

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

    const allowedPeriodvalues = [
      "1m",
      "6m",
      "1yr",
      "3yr",
      "5yr",
      "10yr",
      "max",
    ];

    const allowedFilterValues = [
      "price",
      "pe",
      "sm",
      "evebitda",
      "ptb",
      "mcs",
      "default",
    ];

    const params = {};
    for (const [key, value] of searchParams) {
      console.log(key, ":", value);
      if (key === "period" && value === "default") {
        params[key] = "5yr";
      } else {
        params[key] = value;
      }
    }

    if (params.length > 0) {
      if (!allowedPeriodvalues.includes(params.period)) {
        return NextResponse.json(
          { error: "Please enter valid price value!" },
          { status: 400 },
        );
      }

      if (!allowedFilterValues.includes(params.filter)) {
        return NextResponse.json(
          { error: "Please enter valid filter value!" },
          { status: 400 },
        );
      }
    }

    params.stock_name = String(symbol).toUpperCase();

    const data = await getindianapi("/historical_data", params);

    return NextResponse.json({ data: data });
  } catch (error) {
    console.log(`history api error: ${error.message}`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
