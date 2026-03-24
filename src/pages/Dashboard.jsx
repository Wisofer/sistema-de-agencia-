import {
  Card,
  CardHeader,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  VerticalBarChart,
  TableSkeleton,
} from "../components/ui";
import { useDashboard } from "../hooks/useDashboard";
import { useSettings } from "../hooks/useSettings";
import { formatCurrency, formatDateTime } from "../utils/format";
import { DollarSign, Users, CalendarCheck, CheckCircle, TrendingUp, CalendarDays, FileText, TrendingDown, Wallet } from "lucide-react";
import Skeleton from "react-loading-skeleton";
import { SkeletonTheme } from "react-loading-skeleton";

const skeletonLight = { baseColor: "#e2e8f0", highlightColor: "#f1f5f9" };
const skeletonDark = { baseColor: "#334155", highlightColor: "#475569" };

function DashboardSkeleton() {
  const { settings } = useSettings();
  const sk = settings?.theme === "dark" ? skeletonDark : skeletonLight;
  return (
    <SkeletonTheme baseColor={sk.baseColor} highlightColor={sk.highlightColor}>
      <div className="space-y-6">
        <div className="pb-2 border-b border-primary-100 dark:border-slate-800">
          <Skeleton width={120} height={28} />
          <Skeleton width={260} height={20} className="mt-2" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="border-l-4 border-l-slate-200">
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <Skeleton width={100} height={16} />
                  <Skeleton width={80} height={28} className="mt-2" />
                </div>
                <Skeleton circle width={40} height={40} />
              </div>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <Skeleton width={160} height={22} className="mb-4" />
              <div className="pt-2 pb-2">
                <Skeleton width="100%" height={200} />
              </div>
              <Skeleton width={100} height={14} className="mt-2" />
            </Card>
          </div>
          <div>
            <Card>
              <Skeleton width={180} height={22} className="mb-4" />
              <div className="flex items-center gap-4 pt-2">
                <Skeleton circle width={112} height={112} />
                <div className="space-y-2">
                  <Skeleton width={48} height={28} />
                  <Skeleton width={70} height={16} />
                  <Skeleton width={90} height={16} />
                </div>
              </div>
            </Card>
          </div>
        </div>

        <Card>
          <Skeleton width={160} height={22} className="mb-4" />
          <TableSkeleton columns={2} rows={6} />
        </Card>
      </div>
    </SkeletonTheme>
  );
}

export function Dashboard() {
  const { summary, activity, monthlyIncome, reservationsStatus, loading, error } = useDashboard();

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/30 p-4 text-red-700 dark:text-red-200">
        <p className="font-medium">Error al cargar el panel</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  const totalRevenue = summary?.totalRevenue ?? 0;
  const totalExpenses = summary?.totalExpenses ?? 0;
  const balance = summary?.balance ?? totalRevenue - totalExpenses;
  const incomeFromReservations = summary?.incomeFromReservations ?? 0;
  const incomeFromInvoices = summary?.incomeFromInvoices ?? 0;
  const clientsCount = summary?.clientsCount ?? 0;
  const reservationsCount = summary?.reservationsCount ?? 0;
  const paidReservations = summary?.paidReservationsCount ?? 0;
  const resStatus = reservationsStatus || {};
  const totalRes = resStatus.total ?? reservationsCount;
  const paidRes = resStatus.paid ?? paidReservations;
  const monthlyChartData = (monthlyIncome || []).map((m) => ({ label: m.monthName || m.month || "", value: m.amount || 0 }));

  const cardBase =
    "rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow";

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Panel
        </h1>
        <p className="text-slate-600 dark:text-slate-400">Resumen de tu casillero internacional</p>
      </header>

      {/* Resumen financiero: 3 métricas principales */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Resumen financiero
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className={`${cardBase} border-l-4 border-l-primary-500`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Ingresos totales</p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatCurrency(totalRevenue)}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
            </div>
          </Card>
          <Card className={`${cardBase} border-l-4 border-l-emerald-500`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Balance (ingresos netos)</p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatCurrency(balance)}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
                <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </Card>
          <Card className={`${cardBase} border-l-4 border-l-rose-500`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Egresos totales</p>
                <p className="mt-1.5 text-xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatCurrency(totalExpenses)}</p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center shrink-0">
                <TrendingDown className="w-5 h-5 text-rose-600 dark:text-rose-400" />
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Clientes y pedidos */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Tu negocio
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className={cardBase}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-slate-600 dark:text-slate-300" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Clientes</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{clientsCount}</p>
              </div>
            </div>
          </Card>
          <Card className={cardBase}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                <CalendarCheck className="w-6 h-6 text-slate-600 dark:text-slate-300" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Pedidos</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{totalRes}</p>
              </div>
            </div>
          </Card>
          <Card className={`${cardBase} border-l-4 border-l-emerald-500`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
                <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Pedidos pagados</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                  {paidRes} <span className="text-base font-normal text-slate-500 dark:text-slate-400">/ {totalRes}</span>
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Desglose de ingresos (pedidos + facturas) */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Desglose de ingresos
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className={cardBase}>
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Por pedidos</p>
                <p className="text-lg font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatCurrency(incomeFromReservations)}</p>
              </div>
            </div>
          </Card>
          <Card className={cardBase}>
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Por facturas</p>
                <p className="text-lg font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatCurrency(incomeFromInvoices)}</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Gráfica y estado de pedidos */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Análisis
        </h2>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className={`${cardBase} overflow-hidden`}>
              <div className="px-5 pt-5 pb-2">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Ingresos mensuales</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Últimos meses</p>
              </div>
              <div className="px-5 pb-5 pt-2">
                {monthlyChartData.length > 0 ? (
                  <VerticalBarChart
                    data={monthlyChartData}
                    valueFormat={(v) => formatCurrency(v)}
                    barClassName="bg-primary-500 hover:bg-primary-600 dark:bg-primary-500 dark:hover:bg-primary-400"
                  />
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">Sin datos de ingresos mensuales</p>
                )}
              </div>
            </Card>
          </div>
          <Card className={`${cardBase} flex flex-col justify-center`}>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 px-5 pt-5">Estado de pedidos</h3>
            <div className="flex items-center gap-5 p-5">
              <div className="relative w-28 h-28 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36" aria-hidden>
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-200 dark:text-slate-700" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeDasharray={`${totalRes ? (paidRes / totalRes) * 100 : 0} 100`}
                    className="text-emerald-500 dark:text-emerald-400 transition-all duration-500"
                  />
                </svg>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{paidRes}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">Pagadas</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{totalRes - paidRes} pendientes</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Actividad reciente */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Actividad reciente
        </h2>
        <Card className={`${cardBase} overflow-hidden`}>
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Descripción</TableHeaderCell>
                  <TableHeaderCell>Fecha y hora</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(activity || []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-slate-500 dark:text-slate-400 text-center py-10">
                      No hay actividad reciente
                    </TableCell>
                  </TableRow>
                ) : (
                  (activity || []).map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium text-slate-800 dark:text-slate-200">{a.description}</TableCell>
                      <TableCell className="text-slate-500 dark:text-slate-400 whitespace-nowrap">{formatDateTime(a.time)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </section>
    </div>
  );
}
