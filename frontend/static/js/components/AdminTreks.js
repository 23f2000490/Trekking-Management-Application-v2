import { ref, onMounted } from "vue";
import { api } from "../api.js";
import { useFlash, badgeClass } from "../ui.js";

const blank = () => ({
  name: "", location: "", difficulty: "Easy", duration: 1, total_slots: 10, price: 0,
  start_date: "", end_date: "", status: "Approved", description: "", instructions: "",
});

export default {
  name: "AdminTreks",
  setup() {
    const flash = useFlash();
    const treks = ref([]);
    const staff = ref([]);
    const q = ref("");
    const statusFilter = ref("");
    const showForm = ref(false);
    const editingId = ref(null);
    const form = ref(blank());
    const saving = ref(false);
    const statuses = ["Pending", "Approved", "Open", "Closed", "Started", "Completed"];

    async function load() {
      try {
        const params = new URLSearchParams();
        if (q.value) params.set("q", q.value);
        if (statusFilter.value) params.set("status", statusFilter.value);
        treks.value = (await api("/admin/treks?" + params.toString())).treks;
      } catch (e) { flash.fail(e); }
    }
    async function loadStaff() {
      try { staff.value = (await api("/admin/staff")).staff; } catch (e) { flash.fail(e); }
    }

    function openCreate() {
      form.value = blank(); editingId.value = null; showForm.value = true; flash.clear();
    }
    function openEdit(t) {
      form.value = {
        name: t.name, location: t.location, difficulty: t.difficulty, duration: t.duration,
        total_slots: t.total_slots, price: t.price, start_date: t.start_date, end_date: t.end_date,
        status: t.status, description: t.description || "", instructions: t.instructions || "",
      };
      editingId.value = t.id; showForm.value = true; flash.clear();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function cancel() { showForm.value = false; editingId.value = null; }

    async function save() {
      saving.value = true;
      try {
        if (editingId.value) {
          await api("/admin/treks/" + editingId.value, { method: "PUT", body: form.value });
          flash.ok("Trek updated");
        } else {
          await api("/admin/treks", { method: "POST", body: form.value });
          flash.ok("Trek created");
        }
        showForm.value = false; editingId.value = null;
        await load();
      } catch (e) { flash.fail(e); }
      finally { saving.value = false; }
    }

    async function remove(t) {
      if (!confirm("Delete trek '" + t.name + "'?")) return;
      try {
        await api("/admin/treks/" + t.id, { method: "DELETE" });
        flash.ok("Trek deleted");
        await load();
      } catch (e) { flash.fail(e); }
    }

    async function assign(t, staffId) {
      try {
        await api("/admin/treks/" + t.id + "/assign", { method: "POST", body: { staff_id: staffId || null } });
        flash.ok(staffId ? "Staff assigned" : "Staff unassigned");
        await load();
      } catch (e) { flash.fail(e); await load(); }
    }

    onMounted(() => { load(); loadStaff(); });
    return { flash, treks, staff, q, statusFilter, showForm, editingId, form, saving, statuses,
             load, openCreate, openEdit, cancel, save, remove, assign, badgeClass };
  },
  template: `
    <div>
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h4 class="mb-0">Manage Treks</h4>
        <button class="btn btn-success" @click="openCreate">+ Add Trek</button>
      </div>
      <div v-if="flash.msg.value" class="alert alert-success py-2">{{ flash.msg.value }}</div>
      <div v-if="flash.err.value" class="alert alert-danger py-2">{{ flash.err.value }}</div>

      <div v-if="showForm" class="card shadow-sm mb-4">
        <div class="card-body">
          <h5>{{ editingId ? 'Edit Trek #' + editingId : 'New Trek' }}</h5>
          <form @submit.prevent="save" class="row g-3">
            <div class="col-md-6"><label class="form-label">Trek name</label>
              <input class="form-control" v-model="form.name" required minlength="2"></div>
            <div class="col-md-6"><label class="form-label">Location</label>
              <input class="form-control" v-model="form.location" required minlength="2"></div>
            <div class="col-md-3"><label class="form-label">Difficulty</label>
              <select class="form-select" v-model="form.difficulty">
                <option>Easy</option><option>Moderate</option><option>Hard</option></select></div>
            <div class="col-md-3"><label class="form-label">Duration (days)</label>
              <input type="number" class="form-control" v-model.number="form.duration" required min="1"></div>
            <div class="col-md-3"><label class="form-label">Total slots</label>
              <input type="number" class="form-control" v-model.number="form.total_slots" required min="1"></div>
            <div class="col-md-3"><label class="form-label">Price</label>
              <input type="number" class="form-control" v-model.number="form.price" min="0" step="0.01"></div>
            <div class="col-md-4"><label class="form-label">Start date</label>
              <input type="date" class="form-control" v-model="form.start_date" required></div>
            <div class="col-md-4"><label class="form-label">End date</label>
              <input type="date" class="form-control" v-model="form.end_date" required :min="form.start_date"></div>
            <div class="col-md-4"><label class="form-label">Status</label>
              <select class="form-select" v-model="form.status">
                <option v-for="s in statuses" :key="s">{{ s }}</option></select></div>
            <div class="col-12"><label class="form-label">Description</label>
              <textarea class="form-control" rows="2" v-model="form.description"></textarea></div>
            <div class="col-12"><label class="form-label">Instructions for trekkers (used in reminders)</label>
              <textarea class="form-control" rows="2" v-model="form.instructions"></textarea></div>
            <div class="col-12 d-flex gap-2">
              <button class="btn btn-success" :disabled="saving">{{ saving ? 'Saving...' : 'Save' }}</button>
              <button type="button" class="btn btn-outline-secondary" @click="cancel">Cancel</button>
            </div>
          </form>
        </div>
      </div>

      <form class="row g-2 mb-3" @submit.prevent="load">
        <div class="col-md-6"><input class="form-control" v-model="q" placeholder="Search by trek name, location or ID"></div>
        <div class="col-md-3"><select class="form-select" v-model="statusFilter" @change="load">
          <option value="">All statuses</option><option v-for="s in statuses" :key="s">{{ s }}</option></select></div>
        <div class="col-md-3"><button class="btn btn-outline-success w-100">Search</button></div>
      </form>

      <div class="table-responsive">
        <table class="table table-hover align-middle bg-white shadow-sm">
          <thead class="table-light"><tr>
            <th>ID</th><th>Name</th><th>Location</th><th>Difficulty</th><th>Days</th><th>Dates</th>
            <th>Slots (free/total)</th><th>Status</th><th>Assigned staff</th><th></th></tr></thead>
          <tbody>
            <tr v-if="!treks.length"><td colspan="10" class="text-center text-muted py-4">No treks found</td></tr>
            <tr v-for="t in treks" :key="t.id">
              <td>{{ t.id }}</td><td class="fw-semibold">{{ t.name }}</td><td>{{ t.location }}</td>
              <td><span :class="badgeClass(t.difficulty)">{{ t.difficulty }}</span></td>
              <td>{{ t.duration }}</td>
              <td class="text-nowrap">{{ t.start_date }} to {{ t.end_date }}</td>
              <td>{{ t.available_slots }} / {{ t.total_slots }}</td>
              <td><span :class="badgeClass(t.status)">{{ t.status }}</span></td>
              <td style="min-width:160px">
                <select class="form-select form-select-sm" :value="t.assigned_staff_id || ''"
                        @change="assign(t, $event.target.value)">
                  <option value="">-- none --</option>
                  <option v-for="s in staff" :key="s.id" :value="s.id" :disabled="s.status !== 'Active'">
                    {{ s.name }}{{ s.status !== 'Active' ? ' (' + s.status + ')' : '' }}</option>
                </select>
              </td>
              <td class="text-nowrap">
                <button class="btn btn-sm btn-outline-primary me-1" @click="openEdit(t)">Edit</button>
                <button class="btn btn-sm btn-outline-danger" @click="remove(t)">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
};