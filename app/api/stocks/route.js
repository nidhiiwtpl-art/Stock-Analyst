// /api/stocks?name = ABC 

import { getindianapi } from "@/lib/indianapi";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    console.log(req.url);

    const { searchParams } = new URL(req.url);
    console.log(searchParams);

    const name = searchParams.get("name").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Stock name required to fetch information!" },
        { status: 400 },
      );
    }

    const data = await getindianapi("/stock", { name });
    console.log(data);

    return NextResponse.json({data:data});
  } catch (error) {
    console.log(`Stock Api error : ${error.message}`);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
