import { createApp } from "vue";
import { createRouter, createWebHashHistory } from "vue-router";
import { auth, roleHome } from "./store.js";

import NavBar from "./components/NavBar.js";
import LoginPage from "./components/LoginPage.js";
import RegisterPage from "./components/RegisterPage.js";
import AdminLayout from "./components/AdminLayout.js";
import AdminHome from "./components/AdminHome.js";
import AdminTreks from "./components/AdminTreks.js";
import AdminStaff from "./components/AdminStaff.js";
import AdminUsers from "./components/AdminUsers.js";
import AdminBookings from "./components/AdminBookings.js";
import AdminReports from "./components/AdminReports.js";
import StaffDashboard from "./components/StaffDashboard.js";
import TrekkerDashboard from "./components/TrekkerDashboard.js";

const routes = [
  { path: "/", redirect: "/login" },
  { path: "/login", component: LoginPage, meta: { guest: true } },
  { path: "/register", component: RegisterPage, meta: { guest: true } },
  {
    path: "/admin", component: AdminLayout, meta: { role: "admin" },
    children: [
      { path: "", component: AdminHome },
      { path: "treks", component: AdminTreks },
      { path: "staff", component: AdminStaff },
      { path: "users", component: AdminUsers },
      { path: "bookings", component: AdminBookings },
      { path: "reports", component: AdminReports },
    ],
  },
  { path: "/staff", component: StaffDashboard, meta: { role: "staff" } },
  { path: "/trekker", component: TrekkerDashboard, meta: { role: "trekker" } },
  { path: "/:pathMatch(.*)*", redirect: "/login" },
];

const router = createRouter({ history: createWebHashHistory(), routes });

// Route guard = role based access control on the frontend
// (the real protection is on the Flask API; this just gives a good user experience)
router.beforeEach((to) => {
  const loggedIn = !!auth.token && !!auth.user;

  if (to.meta.guest && loggedIn) return roleHome[auth.user.role];   // already logged in
  if (to.meta.role) {
    if (!loggedIn) return "/login";
    if (auth.user.role !== to.meta.role) return roleHome[auth.user.role];  // wrong role
  }
});

const App = {
  components: { NavBar },
  template: `
    <NavBar />
    <div class="container py-4"><router-view /></div>
  `,
};

createApp(App).use(router).mount("#app");