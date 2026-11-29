import { Navigate, useLocation } from "react-router-dom";
import { isAccountant } from "../utils/roleCheck";

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("webapptoken");
  const location = useLocation();

  if (!token) {
    return <Navigate to="/auth" replace />;
  }

  // Accountant has access ONLY to Accounts Management and Reports
  let employee = null;
  try {
    employee = JSON.parse(localStorage.getItem("loginEmployeeData"));
  } catch {
    employee = null;
  }

  if (isAccountant(employee)) {
    const path = location.pathname.toLowerCase();
    const isAllowed =
      path.startsWith("/accountsection") || path.startsWith("/reports");
    if (!isAllowed) {
      return <Navigate to="/Accountsection" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
