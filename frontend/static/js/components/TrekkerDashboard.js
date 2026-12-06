import { ref, onMounted } from "vue";
import { api } from "../api.js";

export default {
  name: "TrekkerDashboard",
  setup() {
    const message = ref("Loading...");
    onMounted(async () => {
      try {
        const data = await api("/trekker/dashboard");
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
        <h4>Trekker Dashboard</h4>
        <p class="mb-0">{{ message }}</p>
      </div>
    </div>
  `,
};