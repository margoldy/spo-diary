const API_BASE = "/api/v1";

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = { ...(options.headers || {}) };
  
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(API_BASE + path, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  
  if (!res.ok) {
    const errMsg = data?.error?.message || data?.detail || `HTTP ${res.status}`;
    throw new Error(`${res.status}: ${errMsg}`);
  }
  return data;
}

export function fullCoverUrl(url) {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return "http://127.0.0.1:8000" + url;
}