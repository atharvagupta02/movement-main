import express from "express";
import {
  createAttendance,
  createEmployeeAttendance,
  myAttendanceToday,
  employeeAttendanceDay,
  markEmployeeAttendance,
  employeeAttendanceMonth,
  patientAttendanceDay,
  patientAttendanceMonth,
  patientAttendanceYear,
} from "../controllers/attendanceController.js";
import { myAttendanceMonth } from "../controllers/portalController.js";
import {
  enrollTotp,
  confirmTotp,
  totpStatus,
  enrollTotpFor,
  confirmTotpFor,
} from "../controllers/totpController.js";
import {
  createAttendanceQrSession,
  verifyAttendanceQr,
} from "../controllers/qrAttendanceController.js";
import employeeAuth from "../middleware/employeeAuth.js";
import adminOnly from "../middleware/adminOnly.js";
import { nonAccountantGuard } from "../middleware/roleGuard.js";

const attendanceRouter = express.Router();

const attendanceManagerOnly = (req, res, next) => {
  if (!["superadmin", "founder"].includes(req.userRole)) {
    return res.status(403).json({
      success: false,
      message:
        "Only Super Admin and Founder can manage attendance QR codes and authenticator setup.",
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
  createAttendance,
);

// Admin-only staff attendance corrections and reports.
attendanceRouter.post(
  "/createEmployeeAttendance",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  createEmployeeAttendance,
);
attendanceRouter.get(
  "/day",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  employeeAttendanceDay,
);
attendanceRouter.post(
  "/markEmployee",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  markEmployeeAttendance,
);
attendanceRouter.get(
  "/month",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  employeeAttendanceMonth,
);

// Patient attendance reports. Patient attendance is marked manually by staff.
attendanceRouter.get(
  "/patients/day",
  employeeAuth,
  adminOnly,
  patientAttendanceDay,
);
attendanceRouter.get(
  "/patients/month",
  employeeAuth,
  adminOnly,
  patientAttendanceMonth,
);
attendanceRouter.get(
  "/patients/year",
  employeeAuth,
  adminOnly,
  patientAttendanceYear,
);

// TOTP authenticator enrollment and status.
attendanceRouter.post("/totp/enroll", employeeAuth, enrollTotp);
attendanceRouter.post("/totp/confirm", employeeAuth, confirmTotp);
attendanceRouter.get("/totp/status", employeeAuth, totpStatus);
attendanceRouter.post(
  "/totp/enroll-for",
  employeeAuth,
  adminOnly,
  attendanceManagerOnly,
  enrollTotpFor,
);
attendanceRouter.post(
  "/totp/confirm-for",
  employeeAuth,
  adminOnly,
  attendanceManagerOnly,
  confirmTotpFor,
);

// Admin creates a short-lived QR. Employees scan it and verify with their
// registered TOTP authenticator; the server rejects expiry and replay.
attendanceRouter.post(
  "/qr/generate",
  employeeAuth,
  adminOnly,
  attendanceManagerOnly,
  createAttendanceQrSession,
);
attendanceRouter.post("/qr/verify", verifyAttendanceQr);

// Read-only self attendance state remains available to the signed-in employee.
attendanceRouter.get("/me/today", employeeAuth, myAttendanceToday);
attendanceRouter.get("/me/month", employeeAuth, myAttendanceMonth);

export default attendanceRouter;
