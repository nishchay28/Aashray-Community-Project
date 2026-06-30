import { Navigate } from "react-router-dom";
import { getAuthToken, getUserSession } from "../lib/api";

interface ProtectedRouteProps {
  element: React.ReactElement;
  allowedRoles: ("ADMIN" | "STAFF")[];
}

export function ProtectedRoute({ element, allowedRoles }: ProtectedRouteProps) {
  const token = getAuthToken();
  const user = getUserSession();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    if (user.role === "STAFF") {
      // Redirect staff to their primary authorized page
      return <Navigate to="/visitors" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return element;
}
