export default {
  name: "AdminLayout",
  template: `
    <div>
      <ul class="nav nav-pills mb-4 flex-wrap gap-1">
        <li class="nav-item"><router-link class="nav-link" active-class="" exact-active-class="active" to="/admin">Dashboard</router-link></li>
        <li class="nav-item"><router-link class="nav-link" active-class="active" to="/admin/treks">Treks</router-link></li>
        <li class="nav-item"><router-link class="nav-link" active-class="active" to="/admin/staff">Staff</router-link></li>
        <li class="nav-item"><router-link class="nav-link" active-class="active" to="/admin/users">Users</router-link></li>
        <li class="nav-item"><router-link class="nav-link" active-class="active" to="/admin/bookings">Bookings</router-link></li>
        <li class="nav-item"><router-link class="nav-link" active-class="active" to="/admin/reports">Reports</router-link></li>
      </ul>
      <router-view />
    </div>
  `,
};