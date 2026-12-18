const BASE_URL = process.env.INDIANAPI_BASE_URL || "https://stock.indianapi.in";
const API_KEY = process.env.INDIANAPI_KEY;

export const getindianapi = async (endpoint, params = {}) => {
  if (!API_KEY) {
    throw new Error("APIKEY not found");
  }

  const url = new URL(endpoint, BASE_URL);

 

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  console.log(`URL constructed on indianstockapi : ${url}`);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "X-API-KEY": API_KEY,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const responseText = await response.text();
  let data;

  try {
    data = JSON.parse(responseText);
  } catch {
    throw new Error(
      `IndianStockApi has returned invalid data (${response.status})`,
    );
  }

  if (!data || typeof data !== "object") {
    throw new Error(
      `IndianStockApi gave invalid json structure. HTTP ${response.status}`,
    );
  }

  if (!response.ok) {
    const detail =
      data.message || data.error || JSON.stringify(data);
    throw new Error(
      `IndianStockApi request failed (HTTP ${response.status}): ${detail}`,
    );
  }

  return data;
};
