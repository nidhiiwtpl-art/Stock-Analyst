const BASE_URL = process.env.TIGZIG_URL || "https://api.tigzig.com/";

export async function getTigZig(endpoint, params = {}) {
  const url = new URL(endpoint, BASE_URL);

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
