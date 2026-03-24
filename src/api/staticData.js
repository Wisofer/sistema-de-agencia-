/**
 * Datos estáticos para modo demo (VITE_STATIC_DEMO=true).
 * En esta versión no se usa backend: toda la información es local para presentar
 * al cliente cómo se vería el sistema.
 */

import { mockClients } from "../data/clients.js";
import { mockActivity } from "../data/activity.js";
import { mockMonthlyIncome } from "../data/monthlyIncome.js";
import { mockReservations } from "../data/reservations.js";
import { mockInvoices } from "../data/invoices.js";
import { mockEgresos } from "../data/egresos.js";
import { mockUsers } from "../data/users.js";
import { mockWhatsappTemplates } from "../data/whatsappTemplates.js";
import { DEFAULT_COMPANY_NAME, DEFAULT_CURRENCY, DEFAULT_EXCHANGE_RATE } from "../config/brand.js";

const staticUser = {
  id: 1,
  usuario: "admin",
  nombreCompleto: "Administrador Demo",
  rol: "Administrador",
  estado: "Activo",
};

const staticSettings = {
  companyName: DEFAULT_COMPANY_NAME,
  email: "contacto@agencia.com",
  phone: "505 8123 4567",
  address: "Managua, Nicaragua",
  currency: DEFAULT_CURRENCY,
  language: "es",
  exchangeRate: DEFAULT_EXCHANGE_RATE,
  theme: "light",
  soundVolume: 30,
  alertsFacturasVencidas: true,
  alertsRecordatorios: false,
  updatedAt: new Date().toISOString(),
};

function paginate(items, page = 1, pageSize = 20) {
  const p = Math.max(1, Number(page) || 1);
  const ps = Math.max(1, Number(pageSize) || 20);
  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ps));
  const start = (p - 1) * ps;
  const list = items.slice(start, start + ps);
  return { items: list, totalCount, totalPages, page: p, pageSize: ps };
}

function dashboardSummary() {
  const incomeRes = mockReservations
    .filter((r) => r.paymentStatus === "Pagado")
    .reduce((a, r) => a + (r.amount || 0), 0);
  const incomeInv = mockInvoices
    .filter((i) => i.status === "Pagado")
    .reduce((a, i) => a + (i.amount || 0), 0);
  const totalRevenue = incomeRes + incomeInv;
  const totalExpenses = mockEgresos.reduce((a, e) => a + (e.amount || 0), 0);
  const paidCount = mockReservations.filter((r) => r.paymentStatus === "Pagado").length;
  return {
    totalRevenue,
    totalExpenses,
    balance: totalRevenue - totalExpenses,
    clientsCount: mockClients.length,
    reservationsCount: mockReservations.length,
    paidReservationsCount: paidCount,
    incomeFromReservations: incomeRes,
    incomeFromInvoices: incomeInv,
  };
}

function activityWithIds() {
  return mockActivity.map((a, i) => ({
    ...a,
    id: a.id || `A${i + 1}`,
  }));
}

function monthlyWithMonthName() {
  return mockMonthlyIncome.map((m) => ({
    ...m,
    monthName: m.monthName || m.month || m.month,
  }));
}

export function getStaticResponse(pathname, method = "GET", body) {
  const path = pathname.replace(/\?.*$/, "").toLowerCase();

  // Auth
  if (path.includes("/api/auth/login")) {
    return Promise.resolve({ token: "demo-token-estatico", user: staticUser });
  }
  if (path.includes("/api/auth/logout")) {
    return Promise.resolve(null);
  }
  if (path.includes("/api/auth/me")) {
    return Promise.resolve(staticUser);
  }

  // Dashboard
  if (path.includes("/api/dashboard/summary")) {
    return Promise.resolve(dashboardSummary());
  }
  if (path.includes("/api/dashboard/recent-activity")) {
    return Promise.resolve(activityWithIds());
  }
  if (path.includes("/api/dashboard/monthly-income")) {
    return Promise.resolve(monthlyWithMonthName());
  }
  if (path.includes("/api/dashboard/reservations-status")) {
    const total = mockReservations.length;
    const paid = mockReservations.filter((r) => r.paymentStatus === "Pagado").length;
    return Promise.resolve({ total, paid });
  }
  if (path.includes("/api/dashboard/alerts")) {
    return Promise.resolve(null);
  }

  // Settings
  if (path.includes("/api/settings")) {
    if (method === "PUT") return Promise.resolve(body || staticSettings);
    return Promise.resolve(staticSettings);
  }

  // Agency
  if (path.includes("/api/agency")) {
    if (method === "PUT") return Promise.resolve(body || {});
    return Promise.resolve({
      name: staticSettings.companyName,
      email: staticSettings.email,
      phone: staticSettings.phone,
      address: staticSettings.address,
    });
  }

  // Exchange rate
  if (path.includes("/api/exchange-rate")) {
    if (method === "PUT") return Promise.resolve(body || { exchangeRate: DEFAULT_EXCHANGE_RATE });
    return Promise.resolve({ exchangeRate: DEFAULT_EXCHANGE_RATE });
  }

  // Clients
  if (path.includes("/api/clients")) {
    const match = path.match(/\/api\/clients\/(\d+)/);
    const historyMatch = path.match(/\/api\/clients\/(\d+)\/history/);
    if (historyMatch) {
      const clientId = historyMatch[1];
      const client = mockClients.find((c) => String(c.id) === clientId) || mockClients[0];
      const clientReservations = mockReservations.filter((r) => r.clientName === client.name);
      const clientInvoices = mockInvoices.filter((i) => String(i.clientId) === String(clientId));
      const activityFromRes = clientReservations.map((r) => ({
        id: `h-r-${r.id}`,
        time: `${r.startDate} 10:00`,
        description: `Pedido ${r.destination} (${r.startDate} – ${r.endDate}) · C$${r.amount ?? 0} · ${r.paymentStatus}`,
      }));
      const activityFromInv = clientInvoices.map((i) => ({
        id: `h-i-${i.id}`,
        time: `${i.date} 14:00`,
        description: `Factura ${i.id} · ${i.concept || "Factura"} · C$${i.amount ?? 0} · ${i.status}`,
      }));
      const activity = [...activityFromRes, ...activityFromInv]
        .sort((a, b) => (b.time > a.time ? 1 : -1))
        .slice(0, 15);
      const pageSize = Math.max(1, parseInt(new URLSearchParams(pathname.split("?")[1] || "").get("pageSize"), 10) || 10);
      return Promise.resolve({
        client: { ...client },
        reservations: {
          items: clientReservations.map((r) => ({ ...r, paymentMethod: r.paymentMethod || "Cordobas" })),
          totalCount: clientReservations.length,
          totalPages: 1,
          page: 1,
          pageSize,
        },
        sales: { items: [], totalCount: 0, totalPages: 0, page: 1, pageSize },
        invoices: {
          items: clientInvoices,
          totalCount: clientInvoices.length,
          totalPages: 1,
          page: 1,
          pageSize,
        },
        activity,
      });
    }
    if (method === "DELETE" && match) {
      return Promise.resolve(null);
    }
    if (method === "PUT" && match) {
      return Promise.resolve(body ? { ...body, id: match[1] } : mockClients[0]);
    }
    if (method === "POST" && !match) {
      return Promise.resolve({ ...body, id: String(mockClients.length + 1) });
    }
    if (match) {
      const id = match[1];
      const one = mockClients.find((c) => String(c.id) === id);
      if (one) return Promise.resolve(one);
      return Promise.resolve(mockClients[0]);
    }
    const page = new URLSearchParams(pathname.split("?")[1] || "").get("page") || 1;
    const pageSize = new URLSearchParams(pathname.split("?")[1] || "").get("pageSize") || 20;
    return Promise.resolve(paginate(mockClients, page, pageSize));
  }

  // Reservations
  if (path.includes("/api/reservations")) {
    const match = path.match(/\/api\/reservations\/([^/]+)/);
    if (method === "DELETE" && match) return Promise.resolve(null);
    if (method === "PUT" && match) return Promise.resolve(body ? { ...body, id: match[1] } : mockReservations[0]);
    if (method === "POST" && !match) return Promise.resolve({ ...body, id: "R" + (mockReservations.length + 1) });
    if (match) {
      const one = mockReservations.find((r) => String(r.id) === match[1]);
      if (one) return Promise.resolve(one);
      return Promise.resolve(mockReservations[0]);
    }
    const page = new URLSearchParams(pathname.split("?")[1] || "").get("page") || 1;
    const pageSize = new URLSearchParams(pathname.split("?")[1] || "").get("pageSize") || 20;
    return Promise.resolve(paginate(mockReservations, page, pageSize));
  }

  // Expenses
  if (path.includes("/api/expenses")) {
    const match = path.match(/\/api\/expenses\/(\d+)/);
    if (method === "DELETE" && match) return Promise.resolve(null);
    if (method === "PUT" && match) return Promise.resolve(body ? { ...body, id: match[1] } : mockEgresos[0]);
    if (method === "POST" && !match) return Promise.resolve({ ...body, id: "E" + (mockEgresos.length + 1) });
    if (match) {
      const one = mockEgresos.find((e) => String(e.id) === match[1]);
      if (one) return Promise.resolve(one);
      return Promise.resolve(mockEgresos[0]);
    }
    const page = new URLSearchParams(pathname.split("?")[1] || "").get("page") || 1;
    const pageSize = new URLSearchParams(pathname.split("?")[1] || "").get("pageSize") || 20;
    return Promise.resolve(paginate(mockEgresos, page, pageSize));
  }

  // Invoices
  if (path.includes("/api/invoices")) {
    if (path.includes("/next-code")) return Promise.resolve("INV-021");
    if (path.includes("/pdf-url")) return Promise.resolve({ pdfUrl: "" });
    const match = path.match(/\/api\/invoices\/([^/]+)/);
    if (method === "DELETE" && match) return Promise.resolve(null);
    if (method === "PUT" && match) return Promise.resolve(body ? { ...body, id: match[1] } : mockInvoices[0]);
    if (method === "POST" && !match) return Promise.resolve({ ...body, id: "INV-00" + (mockInvoices.length + 1) });
    if (match && !path.includes("/pdf")) {
      const id = match[1];
      const one = mockInvoices.find((i) => String(i.id) === id);
      if (one) return Promise.resolve(one);
      return Promise.resolve(mockInvoices[0]);
    }
    const page = new URLSearchParams(pathname.split("?")[1] || "").get("page") || 1;
    const pageSize = new URLSearchParams(pathname.split("?")[1] || "").get("pageSize") || 20;
    return Promise.resolve(paginate(mockInvoices, page, pageSize));
  }

  // Activity
  if (path.includes("/api/activity")) {
    return Promise.resolve(activityWithIds());
  }

  // Users (usuarios del sistema)
  if (path.includes("/api/users")) {
    const match = path.match(/\/api\/users\/(\d+)/);
    if (method === "DELETE" && match) return Promise.resolve(null);
    if (method === "PUT" && match) {
      const out = body ? { ...body, id: match[1] } : mockUsers[0];
      if (out && out.nombreUsuario != null && out.usuario == null) out.usuario = out.nombreUsuario;
      return Promise.resolve(out);
    }
    if (method === "POST" && !match) {
      const out = { ...body, id: mockUsers.length + 1 };
      if (out.nombreUsuario != null && out.usuario == null) out.usuario = out.nombreUsuario;
      return Promise.resolve(out);
    }
    if (match) {
      const one = mockUsers.find((u) => String(u.id) === match[1]);
      if (one) return Promise.resolve(one);
      return Promise.resolve(mockUsers[0]);
    }
    return Promise.resolve(mockUsers);
  }

  // WhatsApp templates (plantillas de mensajes)
  if (path.includes("/api/whatsapp-templates")) {
    if (path.includes("/default")) {
      const def = mockWhatsappTemplates.find((t) => t.predeterminada) || mockWhatsappTemplates[0];
      return Promise.resolve(def ? { mensaje: def.mensaje } : { mensaje: "Hola {NombreCliente}, factura {NumeroFactura}. Monto: C${Monto}. {EnlacePDF}" });
    }
    const match = path.match(/\/api\/whatsapp-templates\/(\d+)/);
    if (method === "DELETE" && match) return Promise.resolve(null);
    if (method === "PUT" && match) return Promise.resolve(body ? { ...body, id: Number(match[1]) } : mockWhatsappTemplates[0]);
    if (method === "POST" && !match) return Promise.resolve({ ...body, id: mockWhatsappTemplates.length + 1 });
    if (match) {
      const one = mockWhatsappTemplates.find((t) => String(t.id) === match[1]);
      if (one) return Promise.resolve(one);
      return Promise.resolve(mockWhatsappTemplates[0]);
    }
    return Promise.resolve(mockWhatsappTemplates);
  }

  // Reports
  if (path.includes("/api/reports/")) {
    if (path.includes("income-vs-expenses")) {
      const s = dashboardSummary();
      return Promise.resolve({
        incomeFromReservations: s.incomeFromReservations,
        incomeFromInvoices: s.incomeFromInvoices,
        totalIncome: s.totalRevenue,
        totalExpenses: s.totalExpenses,
        balance: s.balance,
      });
    }
    if (path.includes("invoices")) {
      const page = new URLSearchParams(pathname.split("?")[1] || "").get("page") || 1;
      const pageSize = new URLSearchParams(pathname.split("?")[1] || "").get("pageSize") || 20;
      const p = paginate(mockInvoices, page, pageSize);
      return Promise.resolve({
        ...p,
        totalInvoiced: mockInvoices.reduce((a, i) => a + (i.amount || 0), 0),
      });
    }
    if (path.includes("reservations")) {
      const page = new URLSearchParams(pathname.split("?")[1] || "").get("page") || 1;
      const pageSize = new URLSearchParams(pathname.split("?")[1] || "").get("pageSize") || 20;
      const p = paginate(mockReservations, page, pageSize);
      return Promise.resolve({
        ...p,
        totalAmountInCordobas: mockReservations.reduce((a, r) => a + (r.amount || 0), 0),
      });
    }
    if (path.includes("expenses")) {
      const page = new URLSearchParams(pathname.split("?")[1] || "").get("page") || 1;
      const pageSize = new URLSearchParams(pathname.split("?")[1] || "").get("pageSize") || 20;
      const p = paginate(mockEgresos, page, pageSize);
      return Promise.resolve({
        ...p,
        totalAmount: mockEgresos.reduce((a, e) => a + (e.amount || 0), 0),
      });
    }
    if (path.includes("sales")) {
      return Promise.resolve({ items: [], totalCount: 0, totalPages: 0 });
    }
  }

  return Promise.reject(new Error("Ruta estática no definida: " + pathname));
}
