import { ref, onMounted } from "vue";
import { api } from "../api.js";
import { useFlash, badgeClass } from "../ui.js";

const blank = () => ({ name: "", email: "", password: "", contact: "", experience_years: 0, specialization: "" });

export default {
  name: "AdminStaff",
  setup() {
    const flash = useFlash();
    const staff = ref([]);
    const q = ref("");
    const showForm = ref(false);
    const editingId = ref(null);
    const form = ref(blank());
    const saving = ref(false);

    async function load() {
      try {
        const params = new URLSearchParams();
        if (q.value) params.set("q", q.value);
        staff.value = (await api("/admin/staff?" + params.toString())).staff;
      } catch (e) { flash.fail(e); }
    }
    function openCreate() { form.value = blank(); editingId.value = null; showForm.value = true; flash.clear(); }
    function openEdit(s) {
      form.value = { name: s.name, email: s.email, password: "", contact: s.contact || "",
                     experience_years: s.experience_years, specialization: s.specialization || "" };
      editingId.value = s.id; showForm.value = true; flash.clear();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function cancel() { showForm.value = false; editingId.value = null; }

    async function save() {
      saving.value = true;
      try {
        if (editingId.value) {
          const { name, contact, experience_years, specialization } = form.value;
          await api("/admin/staff/" + editingId.value, { method: "PUT", body: { name, contact, experience_years, specialization } });
          flash.ok("Staff updated");
        } else {
          await api("/admin/staff", { method: "POST", body: form.value });
          flash.ok("Staff created. They can now log in with the email and password you set.");
        }
        showForm.value = false; editingId.value = null;
        await load();
      } catch (e) { flash.fail(e); }
      finally { saving.value = false; }
    }

    async function setStatus(s, action) {
      if (action === "blacklist" && !confirm("Blacklist " + s.name + "? They will not be able to log in.")) return;
      try {
        const d = await api("/admin/users/" + s.user_id + "/status", { method: "POST", body: { action } });
        flash.ok(s.name + ": " + d.message);
        await load();
      } catch (e) { flash.fail(e); }
    }

    onMounted(load);
    return { flash, staff, q, showForm, editingId, form, saving, load, openCreate, openEdit, cancel, save, setStatus, badgeClass };
  },
  template: `
    <div>
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h4 class="mb-0">Manage Trek Staff</h4>
        <button class="btn btn-success" @click="openCreate">+ Add Staff</button>
      </div>
      <div v-if="flash.msg.value" class="alert alert-success py-2">{{ flash.msg.value }}</div>
      <div v-if="flash.err.value" class="alert alert-danger py-2">{{ flash.err.value }}</div>

      <div v-if="showForm" class="card shadow-sm mb-4">
        <div class="card-body">
          <h5>{{ editingId ? 'Edit Staff #' + editingId : 'New Staff Member' }}</h5>
          <form @submit.prevent="save" class="row g-3">
            <div class="col-md-6"><label class="form-label">Full name</label>
              <input class="form-control" v-model="form.name" required minlength="2"></div>
            <div class="col-md-6"><label class="form-label">Email (login)</label>
              <input type="email" class="form-control" v-model="form.email" required :disabled="!!editingId"></div>
            <div class="col-md-6" v-if="!editingId"><label class="form-label">Password (min 6 characters)</label>
              <input type="password" class="form-control" v-model="form.password" required minlength="6"></div>
            <div class="col-md-6"><label class="form-label">Contact (10 digits)</label>
              <input class="form-control" v-model="form.contact" pattern="[0-9]{10}" title="Enter a 10 digit number"></div>
            <div class="col-md-6"><label class="form-label">Experience (years)</label>
              <input type="number" class="form-control" v-model.number="form.experience_years" min="0"></div>
            <div class="col-md-6"><label class="form-label">Specialization</label>
              <input class="form-control" v-model="form.specialization"></div>
            <div class="col-12 d-flex gap-2">
              <button class="btn btn-success" :disabled="saving">{{ saving ? 'Saving...' : 'Save' }}</button>
              <button type="button" class="btn btn-outline-secondary" @click="cancel">Cancel</button>
            </div>
          </form>
        </div>
      </div>

      <form class="row g-2 mb-3" @submit.prevent="load">
        <div class="col-md-9"><input class="form-control" v-model="q" placeholder="Search staff by name, email or ID"></div>
        <div class="col-md-3"><button class="btn btn-outline-success w-100">Search</button></div>
      </form>

      <div class="table-responsive">
        <table class="table table-hover align-middle bg-white shadow-sm">
          <thead class="table-light"><tr>
            <th>ID</th><th>Name</th><th>Email</th><th>Contact</th><th>Exp</th><th>Specialization</th>
            <th>Assigned treks</th><th>Status</th><th></th></tr></thead>
          <tbody>
            <tr v-if="!staff.length"><td colspan="9" class="text-center text-muted py-4">No staff found</td></tr>
            <tr v-for="s in staff" :key="s.id">
              <td>{{ s.id }}</td><td class="fw-semibold">{{ s.name }}</td><td>{{ s.email }}</td>
              <td>{{ s.contact || '-' }}</td><td>{{ s.experience_years }}</td><td>{{ s.specialization || '-' }}</td>
              <td>{{ s.assigned_treks.length ? s.assigned_treks.map(t => t.name).join(', ') : '-' }}</td>
              <td><span :class="badgeClass(s.status)">{{ s.status }}</span></td>
              <td class="text-nowrap">
                <button class="btn btn-sm btn-outline-primary me-1" @click="openEdit(s)">Edit</button>
                <button v-if="s.status !== 'Active'" class="btn btn-sm btn-outline-success me-1" @click="setStatus(s, 'activate')">Activate</button>
                <button v-if="s.status === 'Active'" class="btn btn-sm btn-outline-warning me-1" @click="setStatus(s, 'deactivate')">Deactivate</button>
                <button v-if="s.status !== 'Blacklisted'" class="btn btn-sm btn-outline-danger" @click="setStatus(s, 'blacklist')">Blacklist</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
};