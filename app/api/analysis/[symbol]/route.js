import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Analysis from "@/models/Analysis";
import { getStockAnalysisData } from "@/services/marketDataService";

/*
  API: GET /api/analysis/[symbol]

  Required path parameter:
  - symbol: Stock symbol (e.g. RELIANCE, TCS, INFY)

  Query parameters:
  - exchange: nse or bse
  - from: Start date for historical OHLCV data
  - to: End date for historical OHLCV data

  Optional query parameters:
  - exchange: Defaults to "nse"
  - from: Defaults to provider's default date range
  - to: Defaults to provider's default date range

  Cache behaviour:
  - Returns existing analysis if it is less than 15 minutes old.
  - Recalculates and updates MongoDB if analysis is older than 15 minutes.
  - Maintains only the latest analysis document per stock.

  Examples:
  GET /api/analysis/RELIANCE
  GET /api/analysis/RELIANCE?exchange=nse
  GET /api/analysis/RELIANCE?from=2025-12-18&to=2026-12-18
  GET /api/analysis/RELIANCE?exchange=nse&from=2025-12-18&to=2026-12-18
*/

const CACHE_DURATION = 15 * 60 * 1000;

export async function GET(req, context) {
  try {
    const { symbol } = await context.params;
    const { searchParams } = new URL(req.url);
    let exchange = (searchParams.get("exchange") || "nse").toLowerCase();

    const today = new Date();

    const defaultFrom = new Date(today);
    defaultFrom.setMonth(defaultFrom.getMonth() - 18);

    const formatDate = (date) => date.toISOString().split("T")[0];

    const from = searchParams.get("from") || formatDate(defaultFrom);
    const to = searchParams.get("to") || formatDate(today);

    if (!symbol || !symbol.trim()) {
      return NextResponse.json(
        { error: "Symbol is required to get the analysis!" },
        { status: 400 },
      );
    }

    const stockSymbol = symbol.trim().toUpperCase();

    if (!["nse", "bse"].includes(exchange)) {
      return NextResponse.json(
        { error: "Exchange must be nse or bse!" },
        { status: 400 },
      );
    }

    const isValidDate = (date) => {
      if (!date) return false;

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
      }

      const parsedDate = new Date(`${date}T00:00:00.000Z`);

      return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
      );
    };

    if (searchParams.get("from") || searchParams.get("to")) {
      if (!isValidDate(from) || !isValidDate(to)) {
        return NextResponse.json(
          {
            error: "Please enter valid from, to dates in the format YYYY-MM-DD",
          },
          { status: 400 },
        );
      }

      if (from && to && new Date(from) > new Date(to)) {
        return NextResponse.json(
          { error: "from date cannot be greater than to date" },
          { status: 400 },
        );
      }
    }

    await connectDB();

    //if request time is less than 15 min from the previous analysis then the same analysis is sent to the user hence saving EXTERNAL API request.

    // const existingAnalysis = await Analysis.findOne({
    //   symbol: stockSymbol,
    // });

    // if (existingAnalysis) {
    //   const analysisAge =
    //     Date.now() - new Date(existingAnalysis.analysedAt).getTime();

    //   if (analysisAge > 0 && analysisAge < CACHE_DURATION) {
    //     return NextResponse.json(
    //       {
    //         message: "Returning cached results",
    //         cached: true,
    //         data: existingAnalysis,
    //       },
    //       { status: 200 },
    //     );
    //   }
    // }

    // if the new request is more than 15min from the previous request then create a new analysis

    const analysisData = await getStockAnalysisData({
      symbol: stockSymbol,
      exchange: exchange,
      from: from,
      to: to,
    });

    console.log("ANALYSIS DATA BEFORE SAVE:", {
      returns: analysisData.indicators.returns,
    });

    const savedAnalysis = await Analysis.findOneAndUpdate(
      { symbol: stockSymbol },
      {
        $set: {
          ...analysisData,
          symbol: stockSymbol,
          analysedAt: new Date(),
        },
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    console.log("SAVED ANALYSIS:", {
      returns: savedAnalysis.indicators.returns,
    });

    return NextResponse.json(
      {
        message: "Stock analysis updated successfully!",
        cached: false,
        data: savedAnalysis,
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "failed to fetch analysis data!" },
      { status: 500 },
    );
  }
}
