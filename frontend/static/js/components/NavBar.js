import { auth, clearAuth } from "../store.js";
import { api } from "../api.js";
import { useRouter } from "vue-router";

export default {
  name: "NavBar",
  setup() {
    const router = useRouter();
    async function logout() {
      try { await api("/logout", { method: "POST" }); } catch (e) { /* ignore */ }
      clearAuth();
      router.push("/login");
    }
    return { auth, logout };
  },
  template: `
    <nav class="navbar navbar-dark bg-success">
      <div class="container">
        <span class="navbar-brand fw-bold">&#9968; Trekking Management App</span>
        <div v-if="auth.user" class="d-flex align-items-center gap-3 text-white">
          <span>{{ auth.user.name }} <span class="badge bg-light text-success text-capitalize">{{ auth.user.role }}</span></span>
          <button class="btn btn-outline-light btn-sm" @click="logout">Logout</button>
        </div>
      </div>
    </nav>
  `,
};