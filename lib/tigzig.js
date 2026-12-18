const BASE_URL = process.env.TIGZIG_URL || "https://api.tigzig.com/";

export async function getTigZig(endpoint, params = {}) {
  const url = new URL(endpoint, BASE_URL);

  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);

    console.log(`URL build on tigzig.js : ${url}`);
  }

  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }

  return data;
}
