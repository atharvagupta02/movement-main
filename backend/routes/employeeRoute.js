import express from "express";
import {
  createEmployee,
  addEmployee,
  getAllEmployee,
  getEmployeesForReports,
  updateAttendance,
  getEmployeeById,
  updateEmployee,
  deleteEmployeeById,
  loginEmployee,
  forgotPassword,
  verifyOtp,
  resetPassword,
} from "../controllers/employeeController.js";
import employeeAuth from "../middleware/employeeAuth.js";
import adminOnly from "../middleware/adminOnly.js";
import {
  writePermissionGuard,
  editPermissionGuard,
  deletePermissionGuard,
  nonAccountantGuard,
  reportViewPermissionGuard,
} from "../middleware/roleGuard.js";

const router = express.Router();

// Add employee
router.post(
  "/addEmployee",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  writePermissionGuard,
  addEmployee,
);

// Update attendance
router.post(
  "/update-attendance",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  writePermissionGuard,
  updateAttendance,
);

// create employee
router.post(
  "/createEmployee",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  writePermissionGuard,
  createEmployee,
);

// Get all employees
router.get(
  "/getAllEmployee",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  getAllEmployee,
);
router.get(
  "/getEmployeesForReports",
  employeeAuth,
  reportViewPermissionGuard,
  getEmployeesForReports,
);

// get employee by ID
router.get(
  "/getEmployeeById/:id",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  getEmployeeById,
);

// update by id
router.put(
  "/updateEmployee/:id",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  editPermissionGuard,
  updateEmployee,
);

// delete employee
router.delete(
  "/deleteEmployee/:id",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  deletePermissionGuard,
  deleteEmployeeById,
);

// for login employee
router.post("/loginEmployee", loginEmployee);

// Forgot Password, OTP verification & Reset Password
router.post("/forgotPassword", forgotPassword);
router.post("/forgot-password", forgotPassword);
router.post("/verifyOtp", verifyOtp);
router.post("/verify-otp", verifyOtp);
router.post("/resetPassword", resetPassword);
router.post("/reset-password", resetPassword);

export default router;
