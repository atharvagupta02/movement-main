import express from "express";
import {
  createAttendance,
  createEmployeeAttendance,
  myAttendanceToday,
  employeeAttendanceDay,
  employeeAttendanceRange,
  markEmployeeAttendance,
  employeeAttendanceMonth,
  patientAttendanceDay,
  patientAttendanceMonth,
  patientAttendanceRange,
  patientAttendanceYear,
} from "../controllers/attendanceController.js";
import { myAttendanceMonth } from "../controllers/portalController.js";
import {
  enrollTotp,
  confirmTotp,
  totpStatus,
  resetTotpFor,
} from "../controllers/totpController.js";
import { verifyAttendanceQr } from "../controllers/qrAttendanceController.js";
import employeeAuth from "../middleware/employeeAuth.js";
import adminOnly from "../middleware/adminOnly.js";
import {
  nonAccountantGuard,
  writePermissionGuard,
  reportViewPermissionGuard,
} from "../middleware/roleGuard.js";

const attendanceRouter = express.Router();

const attendanceManagerOnly = (req, res, next) => {
  if (!["superadmin", "founder"].includes(req.userRole)) {
    return res.status(403).json({
      success: false,
      message:
        "Only Super Admin and Founder can manage employee authenticator setup.",
    });
  }
  next();
};

// Patient attendance is recorded manually by staff. No patient self-punch or
// patient/staff GPS, clinic Wi-Fi, or IP-location middleware is applied.
attendanceRouter.post(
  "/createAttendance",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  createAttendance,
);

// Admin-only staff attendance corrections and reports.
attendanceRouter.post(
  "/createEmployeeAttendance",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  writePermissionGuard,
  createEmployeeAttendance,
);
attendanceRouter.get(
  "/day",
  employeeAuth,
  reportViewPermissionGuard,
  employeeAttendanceDay,
);
attendanceRouter.post(
  "/markEmployee",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  writePermissionGuard,
  markEmployeeAttendance,
);
attendanceRouter.get(
  "/month",
  employeeAuth,
  reportViewPermissionGuard,
  employeeAttendanceMonth,
);
attendanceRouter.get(
  "/range",
  employeeAuth,
  reportViewPermissionGuard,
  employeeAttendanceRange,
);

// Patient attendance reports. Patient attendance is marked manually by staff.
attendanceRouter.get(
  "/patients/day",
  employeeAuth,
  reportViewPermissionGuard,
  patientAttendanceDay,
);
attendanceRouter.get(
  "/patients/month",
  employeeAuth,
  reportViewPermissionGuard,
  patientAttendanceMonth,
);
attendanceRouter.get(
  "/patients/range",
  employeeAuth,
  reportViewPermissionGuard,
  patientAttendanceRange,
);
attendanceRouter.get(
  "/patients/year",
  employeeAuth,
  reportViewPermissionGuard,
  patientAttendanceYear,
);

// TOTP authenticator enrollment and status.
attendanceRouter.post("/totp/enroll", employeeAuth, enrollTotp);
attendanceRouter.post("/totp/confirm", employeeAuth, confirmTotp);
attendanceRouter.get("/totp/status", employeeAuth, totpStatus);
attendanceRouter.post(
  "/totp/reset-for",
  employeeAuth,
  adminOnly,
  attendanceManagerOnly,
  resetTotpFor,
);

// One permanent QR opens the public attendance page. Employees verify with
// their Employee ID and enrolled TOTP; the backend detects check-in vs checkout.
attendanceRouter.post("/qr/verify", verifyAttendanceQr);

// Read-only self attendance state remains available to the signed-in employee.
attendanceRouter.get("/me/today", employeeAuth, myAttendanceToday);
attendanceRouter.get("/me/month", employeeAuth, myAttendanceMonth);

export default attendanceRouter;
