import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AppLayout } from "./layouts/AppLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Login } from "./pages/Login";
import { CaseStudies } from "./pages/CaseStudies";
import { Children } from "./pages/Children";
import { Dashboard } from "./pages/Dashboard";
import { Donations } from "./pages/Donations";
import { Donors } from "./pages/Donors";
import { Events } from "./pages/Events";
import { Inventory } from "./pages/Inventory";
import { MedicalHistory } from "./pages/MedicalHistory";
import { Reports } from "./pages/Reports";
import { Settings } from "./pages/Settings";
import { StockOut } from "./pages/StockOut";
import { Visitors } from "./pages/Visitors";
import { UserManagement } from "./pages/UserManagement";
import { Reminders } from "./pages/Reminders";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Dashboard />} />,
      },
      {
        path: "donors",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Donors />} />,
      },
      {
        path: "donations",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Donations />} />,
      },
      {
        path: "inventory",
        element: <ProtectedRoute allowedRoles={["ADMIN", "STAFF"]} element={<Inventory />} />,
      },
      {
        path: "stock-out",
        element: <ProtectedRoute allowedRoles={["ADMIN", "STAFF"]} element={<StockOut />} />,
      },
      {
        path: "visitors",
        element: <ProtectedRoute allowedRoles={["ADMIN", "STAFF"]} element={<Visitors />} />,
      },
      {
        path: "children",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Children />} />,
      },
      {
        path: "medical-history",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<MedicalHistory />} />,
      },
      {
        path: "case-studies",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<CaseStudies />} />,
      },
      {
        path: "events",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Events />} />,
      },
      {
        path: "reminders",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Reminders />} />,
      },
      {
        path: "reports",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Reports />} />,
      },

      {
        path: "users",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<UserManagement />} />,
      },
      {
        path: "settings",
        element: <ProtectedRoute allowedRoles={["ADMIN"]} element={<Settings />} />,
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
