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
  requestSelfAttendanceOtp,
  verifySelfAttendanceOtp,
  requestEmployeePunchOtp,
  verifyEmployeePunchOtp,
} from "../controllers/smsAttendanceController.js";
import employeeAuth from "../middleware/employeeAuth.js";
import adminOnly from "../middleware/adminOnly.js";
import { nonAccountantGuard } from "../middleware/roleGuard.js";

const attendanceRouter = express.Router();

// Patient attendance is recorded manually by staff through createAttendance.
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

// Patient attendance reports. Patients do not punch themselves.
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

// Signed-in staff: request a fresh SMS OTP for the next action, then verify it.
attendanceRouter.get("/me/today", employeeAuth, myAttendanceToday);
attendanceRouter.post("/otp/request", employeeAuth, requestSelfAttendanceOtp);
attendanceRouter.post("/selfCheckIn", employeeAuth, verifySelfAttendanceOtp);
attendanceRouter.get("/me/month", employeeAuth, myAttendanceMonth);

// Staff portal: Employee ID -> SMS OTP -> attendance.
attendanceRouter.post("/punch/request-otp", requestEmployeePunchOtp);
attendanceRouter.post("/punch/verify-otp", verifyEmployeePunchOtp);

export default attendanceRouter;
