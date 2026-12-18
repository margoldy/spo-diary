const API_BASE = "/api/v1";
let refreshing = null;

function refreshSession() {
  if (!refreshing) {
    refreshing = fetch(API_BASE + "/auth/refresh", { method: "POST", credentials: "include" })
      .then(response => response.ok, () => false)
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = { ...(options.headers || {}) };
  
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const request = {
    ...options,
    method,
    headers,
    credentials: "include",
  };
  let res = await fetch(API_BASE + path, request);
  if (res.status === 401 && !path.startsWith("/auth/") && !options.signal?.aborted && await refreshSession()) {
    res = await fetch(API_BASE + path, request);
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  
  if (!res.ok) {
    const errMsg = data?.error?.message || data?.detail || `HTTP ${res.status}`;
    throw new Error(`${res.status}: ${errMsg}`);
  }
  return data;
}

export function fullCoverUrl(url) {
  return url || "";
}

export function workPath(work) {
  return `/${work.scope === "private" ? "private" : "work"}/${work.id}`;
}
