// /api/stocks/TCS/ohlc?from=2026-01-01&to=2026-12-18


import { NextResponse } from "next/server";
import { getTejHq } from "@/lib/tejhq";

export async function GET(req, context) {
  const { searchParams } = new URL(req.url);
  const { symbol } = await context.params;
  const exchange = searchParams.get("exchange")?.toLowerCase();

  if (!exchange || !["nse", "bse"].includes(exchange)) {
    return NextResponse.json({ error: "Use exchange=nse or bse" }, { status: 400 });
  }

  try {
    const data = await getTejHq(
      `/v1/ohlcv/${exchange}/${symbol.toUpperCase()}`,
      {
        from: searchParams.get("from"),
        to: searchParams.get("to"),
      }
    );
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}