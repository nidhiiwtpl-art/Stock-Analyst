// http://localhost:3000/api/stocks/reliance/ohlc?exchange=nse



import { NextResponse } from "next/server";
import { getStockOHLCV } from "@/services/ohlcvService";

export async function GET(req, context) {
  try {
    const { searchParams } = new URL(req.url);
    const { symbol } = await context.params;

    const data = await getStockOHLCV({
      symbol,
      exchange: searchParams.get("exchange"),
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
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
