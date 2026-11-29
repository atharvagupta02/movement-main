import React from "react";
import { Navigate } from "react-router-dom";
import { isSuperAdmin } from "../utils/roleCheck";

const ProtectedRouteSuperAdmin = ({ children }) => {
  let employee = null;
  try {
    employee = JSON.parse(localStorage.getItem("loginEmployeeData"));
  } catch {
    employee = null;
  }

  if (!isSuperAdmin(employee)) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export default ProtectedRouteSuperAdmin;
