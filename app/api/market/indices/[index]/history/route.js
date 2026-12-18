import { getTigZig } from "@/lib/tigzig";
import { NextResponse } from "next/server";

// /api/market/indices/[NIFTY50 OR SENSEX]/history
// NIFTY = https://api.tigzig.com/v1/series?ids=^NSEI
// SENSEX = https://api.tigzig.com/v1/series?ids=^BSESN
export async function GET(_req,context) {
  try {
    let { index } = await context.params;
    index = index.trim().toUpperCase();
    let ids;
    if (index === "NIFTY50") {
      ids = "^NSEI";
    } else if (index === "SENSEX") {
      ids = "^BSESN";
    } else {
      return NextResponse.json({
        error: "Please provide valid index choose from : NIFTY50 OR SENSEX",
      });
    }

    const data = await getTigZig("/v1/series", { ids });
    return NextResponse.json(data);
  } catch (error) {
    console.log(`NIFTY, SENSEX API INDICES error: ${error.message}`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
