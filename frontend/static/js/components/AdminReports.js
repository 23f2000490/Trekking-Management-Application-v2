import { ref, computed, onMounted } from "vue";
import { api } from "../api.js";

export default {
  name: "AdminReports",
  setup() {
    const data = ref(null);
    const error = ref("");
    onMounted(async () => {
      try { data.value = await api("/admin/reports"); }
      catch (e) { error.value = e.message; }
    });
    const maxPopular = computed(() => data.value && data.value.popular_treks.length
      ? Math.max(...data.value.popular_treks.map(t => t.bookings)) : 1);
    const entries = (obj) => Object.entries(obj || {});
    return { data, error, maxPopular, entries };
  },
  template: `
    <div>
      <h4 class="mb-3">Trekking Statistics &amp; Reports</h4>
      <div v-if="error" class="alert alert-danger">{{ error }}</div>
      <div v-if="data" class="row g-3">
        <div class="col-lg-6">
          <div class="card shadow-sm h-100"><div class="card-body">
            <h6>Most popular treks</h6>
            <p v-if="!data.popular_treks.length" class="text-muted mb-0">No bookings yet</p>
            <div v-for="t in data.popular_treks" :key="t.id" class="mb-2">
              <div class="d-flex justify-content-between"><span>{{ t.name }}</span><strong>{{ t.bookings }}</strong></div>
              <div class="progress" style="height:8px"><div class="progress-bar bg-success" :style="{ width: (t.bookings / maxPopular * 100) + '%' }"></div></div>
            </div>
          </div></div>
        </div>
        <div class="col-lg-6">
          <div class="card shadow-sm h-100"><div class="card-body">
            <h6>Bookings by status</h6>
            <p v-if="!entries(data.bookings_by_status).length" class="text-muted mb-0">No bookings yet</p>
            <table class="table table-sm mb-0"><tbody>
              <tr v-for="[k, v] in entries(data.bookings_by_status)" :key="k"><td>{{ k }}</td><td class="text-end fw-bold">{{ v }}</td></tr>
            </tbody></table>
          </div></div>
        </div>
        <div class="col-lg-6">
          <div class="card shadow-sm h-100"><div class="card-body">
            <h6>Treks by status</h6>
            <p v-if="!entries(data.treks_by_status).length" class="text-muted mb-0">No treks yet</p>
            <table class="table table-sm mb-0"><tbody>
              <tr v-for="[k, v] in entries(data.treks_by_status)" :key="k"><td>{{ k }}</td><td class="text-end fw-bold">{{ v }}</td></tr>
            </tbody></table>
          </div></div>
        </div>
        <div class="col-lg-6">
          <div class="card shadow-sm h-100"><div class="card-body">
            <h6>Treks by difficulty</h6>
            <p v-if="!entries(data.treks_by_difficulty).length" class="text-muted mb-0">No treks yet</p>
            <table class="table table-sm mb-0"><tbody>
              <tr v-for="[k, v] in entries(data.treks_by_difficulty)" :key="k"><td>{{ k }}</td><td class="text-end fw-bold">{{ v }}</td></tr>
            </tbody></table>
          </div></div>
        </div>
      </div>
    </div>
  `,
};