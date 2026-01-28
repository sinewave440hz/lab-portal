const API_BASE = import.meta.env.VITE_API_BASE || "";

export function buildAuthHeader(creds) {
  if (!creds?.username || !creds?.password) return {};
  const token = btoa(`${creds.username}:${creds.password}`);
  return { Authorization: `Basic ${token}` };
}

export async function apiFetch(path, opts = {}, creds) {
  const headers = {
    "Content-Type": "application/json",
    ...(opts.headers || {}),
    ...buildAuthHeader(creds)
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers
  });

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    throw new Error(payload.error || "Request failed");
  }

  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  listDevices: (creds) => apiFetch("/api/devices", {}, creds),
  createDevice: (data, creds) =>
    apiFetch(
      "/api/devices",
      { method: "POST", body: JSON.stringify(data) },
      creds
    ),
  updateDevice: (id, data, creds) =>
    apiFetch(
      `/api/devices/${id}`,
      { method: "PUT", body: JSON.stringify(data) },
      creds
    ),
  deleteDevice: (id, creds) =>
    apiFetch(`/api/devices/${id}`, { method: "DELETE" }, creds)
};
