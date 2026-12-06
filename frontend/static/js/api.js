import { auth, clearAuth } from "./store.js";

// Small wrapper around fetch: adds the token header and throws readable errors
export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth.token) headers["Authentication-Token"] = auth.token;

  const res = await fetch("/api" + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try { data = await res.json(); } catch (e) { /* no json body */ }

  // token expired / invalid on a protected call -> force re-login
  if (res.status === 401 && path !== "/login") clearAuth();

  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}