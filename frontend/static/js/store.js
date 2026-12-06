import { reactive } from "vue";

// Auth state kept in memory and mirrored to localStorage so a refresh keeps you logged in
const saved = JSON.parse(localStorage.getItem("tma_auth") || "null");

export const auth = reactive({
  token: saved ? saved.token : null,
  user: saved ? saved.user : null,
});

export function setAuth(token, user) {
  auth.token = token;
  auth.user = user;
  localStorage.setItem("tma_auth", JSON.stringify({ token, user }));
}

export function clearAuth() {
  auth.token = null;
  auth.user = null;
  localStorage.removeItem("tma_auth");
}

// Where each role lands after login
export const roleHome = { admin: "/admin", staff: "/staff", trekker: "/trekker" };