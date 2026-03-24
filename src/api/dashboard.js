import { api } from "./client.js";

const qs = (params) => {
  const s = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => { if (v != null && v !== "") s.set(k, v); });
  const str = s.toString();
  return str ? `?${str}` : "";
};

export const dashboardApi = {
  summary: () => api.get("/api/dashboard/summary"),
  recentActivity: () => api.get("/api/dashboard/recent-activity"),
  monthlyIncome: (months) => api.get(`/api/dashboard/monthly-income${qs(months != null ? { months } : {})}`),
  reservationsStatus: () => api.get("/api/dashboard/reservations-status"),
  alerts: () => api.get("/api/dashboard/alerts"),
};
