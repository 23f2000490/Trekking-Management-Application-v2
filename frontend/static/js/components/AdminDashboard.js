import { ref, onMounted } from "vue";
import { api } from "../api.js";

export default {
  name: "AdminDashboard",
  setup() {
    const message = ref("Loading...");
    onMounted(async () => {
      try {
        const data = await api("/admin/dashboard");
        message.value = data.message;
      } catch (e) {
        message.value = e.message;
      }
    });
    return { message };
  },
  template: `
    <div class="card shadow-sm">
      <div class="card-body">
        <h4>Admin Dashboard</h4>
        <p class="mb-0">{{ message }}</p>
      </div>
    </div>
  `,
};