const BASE_URL = process.env.TEJHQ_URL || "https://api.tejhq.dev";

export async function getTejHq(path, params = {}) {
  const url = new URL(path, BASE_URL);

  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }

  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }

  return data;
}