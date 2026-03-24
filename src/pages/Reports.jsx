import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  CalendarDays,
  TrendingUp,
  ArrowDownCircle,
  FileSpreadsheet,
  ChevronRight,
  Calendar,
  Sparkles,
} from "lucide-react";
import { Table, TableHead, TableBody, TableRow, TableHeaderCell, TableCell, Modal, Pagination } from "../components/ui";
import Skeleton from "react-loading-skeleton";
import { SkeletonTheme } from "react-loading-skeleton";
import { useSettings } from "../hooks/useSettings";
import { useReports } from "../hooks/useReports";
import { formatCurrency, formatDate, formatAmountByPaymentMethod } from "../utils/format";
import { downloadExport } from "../api/export";
import { useSnackbar } from "../contexts/SnackbarContext";
import { formatPaymentMethod } from "../utils/paymentMethod";

// -----------------------------------------------------------------------------
// Presets de fechas
// -----------------------------------------------------------------------------

function getDateRange(preset) {
  const today = new Date();
  const y = today.getFullYear();
  const m = today.getMonth();
  const pad = (n) => String(n).padStart(2, "0");
  const to = `${y}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  if (preset === "mes") {
    const from = new Date(y, m, 1);
    return { dateFrom: `${from.getFullYear()}-${pad(from.getMonth() + 1)}-01`, dateTo: to };
  }
  if (preset === "trimestre") {
    const start = new Date(y, m - 2, 1);
    return { dateFrom: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-01`, dateTo: to };
  }
  if (preset === "año") {
    return { dateFrom: `${y}-01-01`, dateTo: to };
  }
  return { dateFrom: "", dateTo: "" };
}

// -----------------------------------------------------------------------------
// Los 5 reportes (backend)
// -----------------------------------------------------------------------------

const REPORTS = [
  {
    id: "income-vs-expenses",
    icon: TrendingUp,
    title: "Resumen financiero",
    description: "Ingresos, egresos y balance del período",
    exportExcelName: "Resumen-financiero.xlsx",
    exportPdfName: "Resumen-financiero.pdf",
    path: "income-vs-expenses",
  },
  {
    id: "invoices",
    icon: FileText,
    title: "Facturas",
    description: "Facturas emitidas y estado",
    exportExcelName: "Reporte-facturas.xlsx",
    exportPdfName: "Reporte-facturas.pdf",
    path: "invoices",
  },
  {
    id: "reservations",
    icon: CalendarDays,
    title: "Pedidos",
    description: "Pedidos internacionales y estado de pago",
    exportExcelName: "Reporte-pedidos.xlsx",
    exportPdfName: "Reporte-pedidos.pdf",
    path: "reservations",
  },
  {
    id: "expenses",
    icon: ArrowDownCircle,
    title: "Egresos",
    description: "Gastos y salidas de dinero",
    exportExcelName: "Reporte-egresos.xlsx",
    exportPdfName: "Reporte-egresos.pdf",
    path: "expenses",
  },
];

const NO_DATA = "No hay datos para el período seleccionado. Prueba otro rango de fechas.";
const NO_DATA_EXPENSES =
  "No hay egresos en este período. Los gastos pueden estar en otro rango (por ejemplo el año anterior). Prueba «Este año» o amplía las fechas.";

// -----------------------------------------------------------------------------
// Contenido del reporte dentro del modal
// -----------------------------------------------------------------------------

function ReportDetailContent({ reportId, reportData, loading, error, page, totalPages, totalCount, pageSize, onPageChange }) {
  const { settings } = useSettings();
  const sk = settings?.theme === "dark" ? { baseColor: "#334155", highlightColor: "#475569" } : { baseColor: "#e2e8f0", highlightColor: "#f1f5f9" };
  if (loading)
    return (
      <SkeletonTheme baseColor={sk.baseColor} highlightColor={sk.highlightColor}>
        <div className="py-6 space-y-2">
          <Skeleton count={6} height={28} />
        </div>
      </SkeletonTheme>
    );
  if (error) return <p className="text-red-600 py-4 text-sm">{error}</p>;
  if (!reportData) return null;

  const items = reportData.items || reportData;
  const arr = Array.isArray(items) ? items : [];

  if (reportId === "income-vs-expenses") {
    const incomeRes = reportData.incomeFromReservations ?? 0;
    const incomeInv = reportData.incomeFromInvoices ?? 0;
    const totalIncome = reportData.totalIncome ?? incomeRes + incomeInv;
    const totalExpenses = reportData.totalExpenses ?? 0;
    const balance = reportData.balance ?? totalIncome - totalExpenses;

    return (
      <div className="space-y-4">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">Ingresos (composición)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-xs font-medium text-slate-600">Por pedidos (pagados)</p>
              <p className="mt-0.5 text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(incomeRes)}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-xs font-medium text-slate-600">Por facturas (pagadas)</p>
              <p className="mt-0.5 text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(incomeInv)}</p>
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-emerald-700 tabular-nums">Total ingresos: {formatCurrency(totalIncome)}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-red-50 border border-red-200 p-4">
            <p className="text-xs font-medium text-red-700 uppercase tracking-wide">Total egresos</p>
            <p className="mt-1 text-xl font-bold text-red-800 tabular-nums">{formatCurrency(totalExpenses)}</p>
          </div>
          <div className="rounded-xl bg-slate-100 border border-slate-200 p-4">
            <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">Balance</p>
            <p className="mt-1 text-xl font-bold text-slate-800 tabular-nums">{formatCurrency(balance)}</p>
          </div>
        </div>
      </div>
    );
  }

  if (reportId === "invoices") {
    const total = reportData.totalInvoiced ?? arr.reduce((a, i) => a + (i.amount || 0), 0);
    if (arr.length === 0) return <p className="text-slate-500 py-6 text-sm">{NO_DATA}</p>;
    return (
      <div className="space-y-3">
        <div className="overflow-x-auto -mx-1">
          <Table className="text-sm min-w-[600px]">
            <TableHead>
              <TableRow>
                <TableHeaderCell className="py-2">Factura</TableHeaderCell>
                <TableHeaderCell className="py-2">Cliente</TableHeaderCell>
                <TableHeaderCell className="py-2">Fecha</TableHeaderCell>
                <TableHeaderCell className="py-2 text-right">Monto</TableHeaderCell>
                <TableHeaderCell className="py-2">Estado</TableHeaderCell>
                <TableHeaderCell className="py-2">Forma de pago</TableHeaderCell>
                <TableHeaderCell className="py-2">Concepto</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {arr.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="py-2 font-medium">{inv.id}</TableCell>
                  <TableCell className="py-2">{inv.client?.name ?? inv.clientName ?? "—"}</TableCell>
                  <TableCell className="py-2">{formatDate(inv.date)}</TableCell>
                  <TableCell className="py-2 text-right tabular-nums">{formatAmountByPaymentMethod(inv.amount, inv.paymentMethod)}</TableCell>
                  <TableCell className="py-2">{inv.status ?? "—"}</TableCell>
                  <TableCell className="py-2 text-slate-600">{formatPaymentMethod(inv.paymentMethod)}</TableCell>
                  <TableCell className="py-2 text-slate-600 max-w-[140px] truncate" title={inv.concept}>{inv.concept ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-sm font-semibold text-slate-700 pt-2 border-t border-slate-100">Total facturado: {formatCurrency(total)}</p>
        {totalPages > 1 && (
          <div className="mt-3">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalCount={totalCount}
              pageSize={pageSize}
              onPageChange={onPageChange}
            />
          </div>
        )}
      </div>
    );
  }

  if (reportId === "reservations") {
    const res = Array.isArray(reportData.items) ? reportData.items : arr;
    const total = reportData.totalAmountInCordobas ?? res.reduce((a, r) => a + (r.amount || 0), 0);
    if (res.length === 0) return <p className="text-slate-500 py-6 text-sm">{NO_DATA}</p>;
    return (
      <div className="space-y-3">
        <div className="overflow-x-auto -mx-1">
          <Table className="text-sm min-w-[620px]">
            <TableHead>
              <TableRow>
                <TableHeaderCell className="py-2">ID</TableHeaderCell>
                <TableHeaderCell className="py-2">Cliente</TableHeaderCell>
                <TableHeaderCell className="py-2">Destino</TableHeaderCell>
                <TableHeaderCell className="py-2">Fechas</TableHeaderCell>
                <TableHeaderCell className="py-2 text-right">Monto</TableHeaderCell>
                <TableHeaderCell className="py-2">Pago</TableHeaderCell>
                <TableHeaderCell className="py-2">Forma de pago</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {res.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="py-2 font-medium">{r.id}</TableCell>
                  <TableCell className="py-2">{r.client?.name ?? r.clientName ?? "—"}</TableCell>
                  <TableCell className="py-2">{r.destination ?? "—"}</TableCell>
                  <TableCell className="py-2">{formatDate(r.startDate)} – {formatDate(r.endDate)}</TableCell>
                  <TableCell className="py-2 text-right tabular-nums">{formatAmountByPaymentMethod(r.amount, r.paymentMethod)}</TableCell>
                  <TableCell className="py-2">{r.paymentStatus ?? "—"}</TableCell>
                  <TableCell className="py-2 text-slate-600">{formatPaymentMethod(r.paymentMethod)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-sm font-semibold text-slate-700 pt-2 border-t border-slate-100">Total pedidos (C$): {formatCurrency(total)}</p>
        {totalPages > 1 && (
          <div className="mt-3">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalCount={totalCount}
              pageSize={pageSize}
              onPageChange={onPageChange}
            />
          </div>
        )}
      </div>
    );
  }

  if (reportId === "expenses") {
    const total = reportData.totalAmount ?? arr.reduce((a, e) => a + (e.amount || 0), 0);
    if (arr.length === 0) return <p className="text-slate-500 py-6 text-sm">{NO_DATA_EXPENSES}</p>;
    return (
      <div className="space-y-3">
        <div className="overflow-x-auto -mx-1">
          <Table className="text-sm min-w-[420px]">
            <TableHead>
              <TableRow>
                <TableHeaderCell className="py-2">Fecha</TableHeaderCell>
                <TableHeaderCell className="py-2">Concepto</TableHeaderCell>
                <TableHeaderCell className="py-2">Categoría</TableHeaderCell>
                <TableHeaderCell className="py-2 text-right">Monto</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {arr.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="py-2">{formatDate(e.date)}</TableCell>
                  <TableCell className="py-2">{e.concept ?? "—"}</TableCell>
                  <TableCell className="py-2">{e.category ?? "—"}</TableCell>
                  <TableCell className="py-2 text-right text-red-700 tabular-nums font-medium">{formatCurrency(e.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="text-sm font-semibold text-slate-700 pt-2 border-t border-slate-100">Total egresos: {formatCurrency(total)}</p>
        {totalPages > 1 && (
          <div className="mt-3">
            <Pagination
              page={page}
              totalPages={totalPages}
              totalCount={totalCount}
              pageSize={pageSize}
              onPageChange={onPageChange}
            />
          </div>
        )}
      </div>
    );
  }

  return null;
}

// -----------------------------------------------------------------------------
// Página Reportes
// -----------------------------------------------------------------------------

export function Reports() {
  const snackbar = useSnackbar();
  const { fetchReport, loading, error } = useReports();

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [reportPage, setReportPage] = useState(1);
  const [chooseReportOpen, setChooseReportOpen] = useState(false);
  const [exportLoading, setExportLoading] = useState({ excel: false, pdf: false });

  const applyPreset = useCallback((preset) => {
    const { dateFrom: from, dateTo: to } = getDateRange(preset);
    setDateFrom(from);
    setDateTo(to);
  }, []);

  useEffect(() => {
    applyPreset("año");
  }, [applyPreset]);

  useEffect(() => {
    if (!selectedReport) {
      setReportData(null);
      return;
    }
    setReportPage(1);
  }, [selectedReport, dateFrom, dateTo]);

  useEffect(() => {
    if (!selectedReport) {
      setReportData(null);
      return;
    }
    setReportData(null);
    let cancelled = false;
    fetchReport(selectedReport, dateFrom || undefined, dateTo || undefined, reportPage).then((data) => {
      if (!cancelled) setReportData(data);
    });
    return () => { cancelled = true; };
  }, [selectedReport, dateFrom, dateTo, reportPage]);

  const openReport = (reportId) => {
    setSelectedReport(reportId);
    setChooseReportOpen(false);
  };

  const reportParams = () => {
    const o = {};
    if (dateFrom) o.dateFrom = dateFrom;
    if (dateTo) o.dateTo = dateTo;
    return o;
  };

  const handleExport = async (report, format) => {
    const key = format;
    setExportLoading((s) => ({ ...s, [key]: true }));
    try {
      const path = `/api/reports/${report.path}`;
      const filename = format === "excel" ? report.exportExcelName : report.exportPdfName;
      await downloadExport(path, format, reportParams(), filename);
      snackbar.success("Descarga iniciada");
    } catch (err) {
      snackbar.error(err?.message || "Error al exportar");
    }
    setExportLoading((s) => ({ ...s, [key]: false }));
  };

  const currentReport = selectedReport ? REPORTS.find((r) => r.id === selectedReport) : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
            Reportes
          </h1>
          <p className="mt-1 text-slate-600 text-sm sm:text-base">
            Resumen financiero, facturas, pedidos y egresos. Todo en un solo lugar.
          </p>
        </header>

        {/* Rango de fechas */}
        <section className="mb-8 p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <Calendar className="h-5 w-5 text-slate-500 shrink-0" />
            <span className="text-sm font-medium text-slate-700 shrink-0">Período:</span>
            <div className="flex flex-wrap gap-2">
              {[
                { key: "mes", label: "Último mes" },
                { key: "trimestre", label: "Último trimestre" },
                { key: "año", label: "Este año" },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors bg-slate-100 text-slate-700 hover:bg-primary-100 hover:text-primary-800"
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              />
              <span className="text-slate-400 text-sm">–</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
              />
            </div>
          </div>
        </section>

        {/* Grid de 5 reportes + CTA Generar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {REPORTS.map((report) => {
            const Icon = report.icon;
            return (
              <button
                key={report.id}
                type="button"
                onClick={() => openReport(report.id)}
                className="group flex items-start gap-4 p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white text-left shadow-sm hover:shadow-md hover:border-primary-200 transition-all duration-200"
              >
                <div className="shrink-0 w-11 h-11 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center group-hover:bg-primary-100 transition-colors">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-800 leading-tight">{report.title}</h3>
                  <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">{report.description}</p>
                  <span className="inline-flex items-center gap-1 mt-2 text-sm font-medium text-primary-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    Ver reporte <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            );
          })}

          {/* Card "Generar reporte" */}
          <button
            type="button"
            onClick={() => setChooseReportOpen(true)}
            className="flex items-center justify-center gap-3 p-4 sm:p-5 rounded-2xl border-2 border-dashed border-primary-200 bg-primary-50/50 text-primary-700 hover:bg-primary-100 hover:border-primary-300 transition-all duration-200"
          >
            <Sparkles className="h-6 w-6 shrink-0" />
            <span className="font-semibold text-left">Generar reporte</span>
          </button>
        </div>
      </div>

      {/* Modal elegir reporte (Generar reporte) */}
      <Modal open={chooseReportOpen} onClose={() => setChooseReportOpen(false)} title="¿Qué reporte necesitas?" size="md">
        <div className="space-y-2">
          {REPORTS.map((report) => {
            const Icon = report.icon;
            return (
              <button
                key={report.id}
                type="button"
                onClick={() => openReport(report.id)}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-primary-200 text-left transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5 text-primary-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-800">{report.title}</p>
                  <p className="text-sm text-slate-500 truncate">{report.description}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Modal detalle del reporte + export */}
      <Modal
        open={!!selectedReport}
        onClose={() => setSelectedReport(null)}
        title={currentReport?.title ?? "Reporte"}
        size="xl"
      >
        {currentReport && (
          <>
            <div className="flex flex-wrap items-center gap-3 mb-4 pb-4 border-b border-slate-200">
              <span className="text-sm text-slate-600">Rango:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExport(currentReport, "excel")}
                  disabled={exportLoading.excel}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Descargar Excel
                </button>
                <button
                  type="button"
                  onClick={() => handleExport(currentReport, "pdf")}
                  disabled={exportLoading.pdf}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
                >
                  <FileText className="h-4 w-4" />
                  Descargar PDF
                </button>
              </div>
            </div>
            <ReportDetailContent
              reportId={selectedReport}
              reportData={reportData}
              loading={loading}
              error={error}
              page={reportPage}
              totalPages={reportData?.totalPages ?? 0}
              totalCount={reportData?.totalCount ?? 0}
              pageSize={reportData?.pageSize ?? 20}
              onPageChange={setReportPage}
            />
          </>
        )}
      </Modal>
    </div>
  );
}
