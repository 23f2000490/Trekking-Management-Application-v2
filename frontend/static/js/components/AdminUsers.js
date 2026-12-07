import { ref, onMounted } from "vue";
import { api } from "../api.js";
import { useFlash, badgeClass } from "../ui.js";

export default {
  name: "AdminUsers",
  setup() {
    const flash = useFlash();
    const users = ref([]);
    const q = ref("");

    async function load() {
      try {
        const params = new URLSearchParams();
        if (q.value) params.set("q", q.value);
        users.value = (await api("/admin/users?" + params.toString())).users;
      } catch (e) { flash.fail(e); }
    }
    async function setStatus(u, action) {
      if (action === "blacklist" && !confirm("Blacklist " + u.name + "? They will not be able to log in.")) return;
      try {
        const d = await api("/admin/users/" + u.id + "/status", { method: "POST", body: { action } });
        flash.ok(u.name + ": " + d.message);
        await load();
      } catch (e) { flash.fail(e); }
    }
    onMounted(load);
    return { flash, users, q, load, setStatus, badgeClass };
  },
  template: `
    <div>
      <h4 class="mb-3">Manage Users (Trekkers)</h4>
      <div v-if="flash.msg.value" class="alert alert-success py-2">{{ flash.msg.value }}</div>
      <div v-if="flash.err.value" class="alert alert-danger py-2">{{ flash.err.value }}</div>
      <form class="row g-2 mb-3" @submit.prevent="load">
        <div class="col-md-9"><input class="form-control" v-model="q" placeholder="Search users by name, email or ID"></div>
        <div class="col-md-3"><button class="btn btn-outline-success w-100">Search</button></div>
      </form>
      <div class="table-responsive">
        <table class="table table-hover align-middle bg-white shadow-sm">
          <thead class="table-light"><tr>
            <th>ID</th><th>Name</th><th>Email</th><th>Contact</th><th>Joined</th><th>Bookings</th><th>Status</th><th></th></tr></thead>
          <tbody>
            <tr v-if="!users.length"><td colspan="8" class="text-center text-muted py-4">No users found</td></tr>
            <tr v-for="u in users" :key="u.id">
              <td>{{ u.id }}</td><td class="fw-semibold">{{ u.name }}</td><td>{{ u.email }}</td>
              <td>{{ u.contact || '-' }}</td><td>{{ u.joined }}</td><td>{{ u.total_bookings }}</td>
              <td><span :class="badgeClass(u.status)">{{ u.status }}</span></td>
              <td class="text-nowrap">
                <button v-if="u.status !== 'Active'" class="btn btn-sm btn-outline-success me-1" @click="setStatus(u, 'activate')">Activate</button>
                <button v-if="u.status === 'Active'" class="btn btn-sm btn-outline-warning me-1" @click="setStatus(u, 'deactivate')">Deactivate</button>
                <button v-if="u.status !== 'Blacklisted'" class="btn btn-sm btn-outline-danger" @click="setStatus(u, 'blacklist')">Blacklist</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
};