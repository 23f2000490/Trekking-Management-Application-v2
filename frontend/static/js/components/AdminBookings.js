import { ref, onMounted } from "vue";
import { api } from "../api.js";
import { useFlash, badgeClass } from "../ui.js";

export default {
  name: "AdminBookings",
  setup() {
    const flash = useFlash();
    const bookings = ref([]);
    const q = ref("");
    const statusFilter = ref("");

    async function load() {
      try {
        const params = new URLSearchParams();
        if (q.value) params.set("q", q.value);
        if (statusFilter.value) params.set("status", statusFilter.value);
        bookings.value = (await api("/admin/bookings?" + params.toString())).bookings;
      } catch (e) { flash.fail(e); }
    }
    onMounted(load);
    return { flash, bookings, q, statusFilter, load, badgeClass };
  },
  template: `
    <div>
      <h4 class="mb-3">All Bookings &amp; Trekking History</h4>
      <div v-if="flash.err.value" class="alert alert-danger py-2">{{ flash.err.value }}</div>
      <form class="row g-2 mb-3" @submit.prevent="load">
        <div class="col-md-6"><input class="form-control" v-model="q" placeholder="Search by user name, trek name or booking ID"></div>
        <div class="col-md-3"><select class="form-select" v-model="statusFilter" @change="load">
          <option value="">All statuses</option><option>Booked</option><option>Cancelled</option><option>Completed</option></select></div>
        <div class="col-md-3"><button class="btn btn-outline-success w-100">Search</button></div>
      </form>
      <div class="table-responsive">
        <table class="table table-hover align-middle bg-white shadow-sm">
          <thead class="table-light"><tr>
            <th>Booking ID</th><th>User</th><th>Trek</th><th>Location</th><th>Trek dates</th>
            <th>Booked on</th><th>Status</th><th>Payment</th></tr></thead>
          <tbody>
            <tr v-if="!bookings.length"><td colspan="8" class="text-center text-muted py-4">No bookings found</td></tr>
            <tr v-for="b in bookings" :key="b.id">
              <td>{{ b.id }}</td><td>{{ b.user_name }} <small class="text-muted">(#{{ b.user_id }})</small></td>
              <td>{{ b.trek_name }}</td><td>{{ b.location }}</td>
              <td class="text-nowrap">{{ b.start_date }} to {{ b.end_date }}</td>
              <td>{{ b.booking_date ? b.booking_date.slice(0, 10) : '-' }}</td>
              <td><span :class="badgeClass(b.status)">{{ b.status }}</span></td>
              <td><span :class="badgeClass(b.payment_status)">{{ b.payment_status }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
};