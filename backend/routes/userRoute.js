import express from "express";
import {
  createUser,
  loginUser,
  getAllUsers,
  getUser,
  deleteUser,
} from "../controllers/userController.js";
import employeeAuth from "../middleware/employeeAuth.js";
import adminOnly from "../middleware/adminOnly.js";
import {
  nonAccountantGuard,
  deletePermissionGuard,
} from "../middleware/roleGuard.js";
const router = express.Router();

router.post("/createUser", createUser);
router.post("/loginUser", loginUser);
router.get(
  "/getAllUsers",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  getAllUsers,
);
router.get(
  "/getUser/:userId",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  getUser,
);
router.delete(
  "/deleteUser/:userId",
  employeeAuth,
  adminOnly,
  nonAccountantGuard,
  deletePermissionGuard,
  deleteUser,
);

export default router;
