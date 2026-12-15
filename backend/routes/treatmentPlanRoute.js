import express from "express";
import {
  createTreatmentPlan,
  getTreatmentPlans,
} from "../controllers/TreatmentPlanController.js";

import employeeAuth from "../middleware/employeeAuth.js";
import {
  nonAccountantGuard,
  writePermissionGuard,
} from "../middleware/roleGuard.js";
const router = express.Router();

router.post(
  "/createTreatmentPlane",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  createTreatmentPlan,
);
router.get(
  "/getTreatmentPlan",
  employeeAuth,
  nonAccountantGuard,
  getTreatmentPlans,
);

export default router;
