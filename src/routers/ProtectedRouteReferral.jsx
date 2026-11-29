import React from "react";
import { Navigate } from "react-router-dom";
import { canAccessReferrals } from "../utils/roleCheck";

const ProtectedRouteReferral = ({ children }) => {
  let employee = null;
  try {
    employee = JSON.parse(localStorage.getItem("loginEmployeeData"));
  } catch {
    employee = null;
  }

  if (!canAccessReferrals(employee)) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export default ProtectedRouteReferral;
