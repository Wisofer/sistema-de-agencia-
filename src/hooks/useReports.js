import { useState, useCallback } from "react";
import { reportsApi } from "../api/reports.js";
import { DEFAULT_PAGE_SIZE } from "../config/brand.js";

export function useReports() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchReport = useCallback(async (reportId, dateFrom, dateTo, page = 1, pageSize = DEFAULT_PAGE_SIZE) => {
    setLoading(true);
    setError(null);
    const params = {
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page,
      pageSize,
    };
    try {
      switch (reportId) {
        case "income-vs-expenses":
          return await reportsApi.incomeVsExpenses(params);
        case "invoices":
          return await reportsApi.invoices(params);
        case "reservations":
          return await reportsApi.reservations(params);
        case "expenses":
          return await reportsApi.expenses(params);
        default:
          return null;
      }
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { fetchReport, loading, error };
}
