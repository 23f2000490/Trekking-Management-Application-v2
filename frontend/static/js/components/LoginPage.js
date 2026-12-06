import { ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../api.js";
import { setAuth, roleHome } from "../store.js";

export default {
  name: "LoginPage",
  setup() {
    const router = useRouter();
    const email = ref("");
    const password = ref("");
    const error = ref("");
    const loading = ref(false);

    async function submit() {
      error.value = "";
      loading.value = true;
      try {
        const data = await api("/login", { method: "POST", body: { email: email.value, password: password.value } });
        setAuth(data.token, data.user);
        router.push(roleHome[data.user.role]);   // role based redirect
      } catch (e) {
        error.value = e.message;
      } finally {
        loading.value = false;
      }
    }
    return { email, password, error, loading, submit };
  },
  template: `
    <div class="row justify-content-center">
      <div class="col-md-5">
        <div class="card shadow-sm">
          <div class="card-body p-4">
            <h4 class="mb-3">Login</h4>
            <div v-if="error" class="alert alert-danger">{{ error }}</div>
            <form @submit.prevent="submit">
              <div class="mb-3">
                <label class="form-label">Email</label>
                <input type="email" class="form-control" v-model="email" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Password</label>
                <input type="password" class="form-control" v-model="password" required>
              </div>
              <button class="btn btn-success w-100" :disabled="loading">{{ loading ? 'Logging in...' : 'Login' }}</button>
            </form>
            <p class="mt-3 mb-0 text-center">New trekker? <router-link to="/register">Register here</router-link></p>
          </div>
        </div>
      </div>
    </div>
  `,
};