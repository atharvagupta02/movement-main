import express from "express";
import employeeAuth from "../middleware/employeeAuth.js";
import adminOnly from "../middleware/adminOnly.js";
import {
  writePermissionGuard,
  deletePermissionGuard,
  reportViewPermissionGuard,
} from "../middleware/roleGuard.js";
import {
  getAllDeposits,
  createDeposit,
  updateDeposit,
  deleteDeposit,
} from "../controllers/accountController.js";

const accountRouter = express.Router();

accountRouter.get(
  "/getAllDeposits",
  employeeAuth,
  reportViewPermissionGuard,
  getAllDeposits,
);
accountRouter.post(
  "/createDeposit",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  createDeposit,
);
accountRouter.put(
  "/updateDeposit/:id",
  employeeAuth,
  adminOnly,
  writePermissionGuard,
  updateDeposit,
);
accountRouter.delete(
  "/deleteDeposit/:id",
  employeeAuth,
  adminOnly,
  deletePermissionGuard,
  deleteDeposit,
);

export default accountRouter;
