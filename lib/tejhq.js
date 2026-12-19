const BASE_URL = process.env.TEJHQ_URL || "https://api.tejhq.dev";

export async function getTejHq(path, params = {}) {
  const url = new URL(path, BASE_URL);

for (const [key, value] of Object.entries(params)) {
  if (value !== undefined && value !== null) {
    url.searchParams.set(key, String(value));
  }
}

  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }

  return data;
}