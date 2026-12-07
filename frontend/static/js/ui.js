import { ref } from "vue";

// Small success/error message helper used by every admin screen
export function useFlash() {
  const msg = ref("");
  const err = ref("");
  return {
    msg, err,
    ok(text) { msg.value = text; err.value = ""; },
    fail(e) { err.value = e.message || String(e); msg.value = ""; },
    clear() { msg.value = ""; err.value = ""; },
  };
}

// Bootstrap badge colour for any status text
export function badgeClass(status) {
  const map = {
    Active: "bg-success", Open: "bg-success", Booked: "bg-primary", Approved: "bg-info text-dark",
    Pending: "bg-secondary", Closed: "bg-dark", Started: "bg-warning text-dark",
    Completed: "bg-success", Cancelled: "bg-danger", Deactivated: "bg-warning text-dark",
    Inactive: "bg-warning text-dark", Blacklisted: "bg-danger",
    Easy: "bg-success", Moderate: "bg-warning text-dark", Hard: "bg-danger",
    Paid: "bg-success",
  };
  return "badge " + (map[status] || "bg-secondary");
}