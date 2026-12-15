import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { isEmployeeAdmin } from "../utils/adminCheck";
import { isAccountant } from "../utils/roleCheck";

const ProtectedRouteAdmin = ({ children }) => {
  const employee = JSON.parse(localStorage.getItem("loginEmployeeData"));
  const location = useLocation();

  if (!isEmployeeAdmin(employee) && !isAccountant(employee)) {
    return <Navigate to="/" replace />;
  }

  // Accountant has access ONLY to Accounts Management and Reports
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

export default ProtectedRouteAdmin;
