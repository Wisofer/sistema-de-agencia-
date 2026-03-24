import { useState, useCallback, useEffect } from "react";
import { dashboardApi } from "../api/dashboard.js";

export function useDashboard() {
  const [summary, setSummary] = useState(null);
  const [activity, setActivity] = useState([]);
  const [monthlyIncome, setMonthlyIncome] = useState([]);
  const [reservationsStatus, setReservationsStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sum, act, monthly, resStatus] = await Promise.all([
        dashboardApi.summary(),
        dashboardApi.recentActivity(),
        dashboardApi.monthlyIncome(),
        dashboardApi.reservationsStatus(),
      ]);
      setSummary(sum || {});
      setActivity(Array.isArray(act) ? act : []);
      setMonthlyIncome(Array.isArray(monthly) ? monthly : []);
      setReservationsStatus(resStatus || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { summary, activity, monthlyIncome, reservationsStatus, loading, error, refetch: fetchAll };
}
