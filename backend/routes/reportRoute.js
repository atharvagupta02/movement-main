import express from "express";
import {
  createBill,
  getBill,
  processRefund,
  recordBillPayment,
  getRefunds,
  getInvestments,
  createInvestment,
  updateInvestment,
  deleteInvestment,
  createExpenses,
  getExpenses,
  updateExpenses,
  deleteExpenses,
  createInventory,
  getInventory,
  updateInventory,
  deleteInventory,
  createRent,
  getRent,
  createSalary,
  getSalary,
  getSummary,
  updateBillPaymentStatus,
  updateBill,
  deleteBill,
  getNextBillNumberHandler,
  updateRentStatus,
  deleteRent,
  updateSalaryPaidStatus,
} from "../controllers/reportsController.js";

import employeeAuth from "../middleware/employeeAuth.js";
import adminOnly from "../middleware/adminOnly.js";
import {
  writePermissionGuard,
  editPermissionGuard,
  deletePermissionGuard,
  reportViewPermissionGuard,
} from "../middleware/roleGuard.js";

const reportRouter = express.Router();

/* Bills */
reportRouter.get("/nextBillNumber", employeeAuth, getNextBillNumberHandler);
reportRouter.post("/bill", employeeAuth, writePermissionGuard, createBill);
reportRouter.post(
  "/createBill",
  employeeAuth,
  writePermissionGuard,
  createBill,
);
reportRouter.get("/bill", employeeAuth, reportViewPermissionGuard, getBill);
reportRouter.put("/bill/:id", employeeAuth, writePermissionGuard, updateBill);
reportRouter.put(
  "/updateBill/:id",
  employeeAuth,
  writePermissionGuard,
  updateBill,
);
reportRouter.delete(
  "/bill/:id",
  employeeAuth,
  deletePermissionGuard,
  deleteBill,
);
reportRouter.delete(
  "/deleteBill/:id",
  employeeAuth,
  deletePermissionGuard,
  deleteBill,
);

/* Record a later payment on a partially paid bill (Super Admin, Founder, Accountant) */
reportRouter.post(
  "/bill/:id/payment",
  employeeAuth,
  editPermissionGuard,
  recordBillPayment,
);

/* Refunds */
reportRouter.post(
  "/bill/:id/refund",
  employeeAuth,
  writePermissionGuard,
  processRefund,
);
reportRouter.get(
  "/refunds",
  employeeAuth,
  reportViewPermissionGuard,
  getRefunds,
);
reportRouter.get(
  "/refund",
  employeeAuth,
  reportViewPermissionGuard,
  getRefunds,
);
reportRouter.get(
  "/bill/refunds",
  employeeAuth,
  reportViewPermissionGuard,
  getRefunds,
);

/* Investments */
reportRouter.get(
  "/investments",
  employeeAuth,
  reportViewPermissionGuard,
  getInvestments,
);
reportRouter.get(
  "/investment",
  employeeAuth,
  reportViewPermissionGuard,
  getInvestments,
);
reportRouter.post(
  "/investments",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  createInvestment,
);
reportRouter.post(
  "/investment",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  createInvestment,
);
reportRouter.put(
  "/investments/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateInvestment,
);
reportRouter.put(
  "/investment/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateInvestment,
);
reportRouter.delete(
  "/investments/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteInvestment,
);
reportRouter.delete(
  "/investment/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteInvestment,
);

/* Expenses */
reportRouter.post(
  "/expenses",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  createExpenses,
);
reportRouter.get(
  "/expenses",
  employeeAuth,
  reportViewPermissionGuard,
  getExpenses,
);
reportRouter.put(
  "/expenses/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateExpenses,
);
reportRouter.put(
  "/updateExpenses/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateExpenses,
);
reportRouter.delete(
  "/expenses/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteExpenses,
);
reportRouter.delete(
  "/deleteExpenses/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteExpenses,
);

/* Inventory */
reportRouter.post(
  "/inventory",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  createInventory,
);
reportRouter.get(
  "/inventory",
  employeeAuth,
  reportViewPermissionGuard,
  getInventory,
);
reportRouter.put(
  "/inventory/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateInventory,
);
reportRouter.put(
  "/updateInventory/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateInventory,
);
reportRouter.delete(
  "/inventory/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteInventory,
);
reportRouter.delete(
  "/deleteInventory/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteInventory,
);

/* Rent */
reportRouter.post(
  "/rent",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  createRent,
);
reportRouter.get("/rent", employeeAuth, reportViewPermissionGuard, getRent);
reportRouter.put(
  "/rent/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateRentStatus,
);
reportRouter.delete(
  "/rent/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteRent,
);

/* Salary */
reportRouter.post(
  "/salary",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  createSalary,
);
reportRouter.get("/salary", employeeAuth, reportViewPermissionGuard, getSalary);
reportRouter.put(
  "/salary/:entryId/:empId",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateSalaryPaidStatus,
);

/* Summary */
reportRouter.get(
  "/summary",
  employeeAuth,
  reportViewPermissionGuard,
  getSummary,
);

export default reportRouter;
