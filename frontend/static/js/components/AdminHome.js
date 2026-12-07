import { ref, onMounted } from "vue";
import { api } from "../api.js";

export default {
  name: "AdminHome",
  setup() {
    const stats = ref(null);
    const error = ref("");
    onMounted(async () => {
      try { stats.value = await api("/admin/dashboard"); }
      catch (e) { error.value = e.message; }
    });
    const cards = [
      { key: "total_treks", label: "Total Treks", color: "success", link: "/admin/treks" },
      { key: "total_users", label: "Total Users (Trekkers)", color: "primary", link: "/admin/users" },
      { key: "total_staff", label: "Total Staff", color: "warning", link: "/admin/staff" },
      { key: "total_bookings", label: "Total Bookings", color: "danger", link: "/admin/bookings" },
    ];
    return { stats, error, cards };
  },
  template: `
    <div>
      <h4 class="mb-3">Admin Dashboard</h4>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div class="row g-3">
        <div class="col-6 col-lg-3" v-for="c in cards" :key="c.key">
          <router-link :to="c.link" class="text-decoration-none">
            <div class="card shadow-sm h-100" :class="'border-' + c.color">
              <div class="card-body text-center">
                <div class="display-5 fw-bold" :class="'text-' + c.color">{{ stats ? stats[c.key] : '-' }}</div>
                <div class="text-muted">{{ c.label }}</div>
              </div>
            </div>
          </router-link>
        </div>
      </div>
    </div>
  `,
};