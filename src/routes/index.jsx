import { createBrowserRouter, Navigate } from "react-router-dom";
import { Layout } from "../components/layouts";
import { ProtectedRoute } from "../components/ProtectedRoute.jsx";
import { SettingsProvider } from "../contexts/SettingsContext.jsx";
import {
  Dashboard,
  Login,
  Clients,
  Reservations,
  Invoices,
  Expenses,
  Reports,
  Settings,
} from "../pages";

// Rutas de Servicios web y Testimonios ocultas para esta versión de presentación.
export const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/sales", element: <Navigate to="/" replace /> },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <SettingsProvider>
          <Layout />
        </SettingsProvider>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: "clients", element: <Clients /> },
      { path: "reservations", element: <Reservations /> },
      { path: "invoices", element: <Invoices /> },
      { path: "egresos", element: <Expenses /> },
      { path: "reports", element: <Reports /> },
      { path: "settings", element: <Settings /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
