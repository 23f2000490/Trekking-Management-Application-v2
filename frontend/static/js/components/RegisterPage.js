import { ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../api.js";

export default {
  name: "RegisterPage",
  setup() {
    const router = useRouter();
    const form = ref({ name: "", email: "", contact: "", password: "", confirm: "" });
    const error = ref("");
    const loading = ref(false);

    async function submit() {
      error.value = "";
      if (form.value.password !== form.value.confirm) {
        error.value = "Passwords do not match";
        return;
      }
      loading.value = true;
      try {
        const { name, email, contact, password } = form.value;
        await api("/register", { method: "POST", body: { name, email, contact, password } });
        alert("Registration successful! Please log in.");
        router.push("/login");
      } catch (e) {
        error.value = e.message;
      } finally {
        loading.value = false;
      }
    }
    return { form, error, loading, submit };
  },
  template: `
    <div class="row justify-content-center">
      <div class="col-md-6">
        <div class="card shadow-sm">
          <div class="card-body p-4">
            <h4 class="mb-3">Trekker Registration</h4>
            <div v-if="error" class="alert alert-danger">{{ error }}</div>
            <form @submit.prevent="submit">
              <div class="mb-3">
                <label class="form-label">Full name</label>
                <input class="form-control" v-model="form.name" required minlength="2" maxlength="100">
              </div>
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" v-model="form.email" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Contact (10 digits)</label>
                <input class="form-control" v-model="form.contact" pattern="[0-9]{10}" title="Enter a 10 digit number">
              </div>
              <div class="mb-3">
                <label class="form-label">Password (min 6 characters)</label>
                <input type="password" class="form-control" v-model="form.password" required minlength="6">
              </div>
              <div class="mb-3">
                <label class="form-label">Confirm password</label>
                <input type="password" class="form-control" v-model="form.confirm" required>
              </div>
              <button class="btn btn-success w-100" :disabled="loading">{{ loading ? 'Please wait...' : 'Register' }}</button>
            </form>
            <p class="mt-3 mb-0 text-center">Already registered? <router-link to="/login">Login</router-link></p>
          </div>
        </div>
      </div>
    </div>
  `,
};