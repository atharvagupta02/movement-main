import express from "express";

import {
  createNeurologicalForm,
  createMusculoskeletalForm,
  createPilatesForm,
  createObesityForm,
  getNeurologicalForm,
  getMusculoskeletalForm,
  getObesityForm,
  getPilatesForm,
  updateNeurologicalForm,
  updateMusculoskeletalForm,
  updateObesityForm,
  updatePilatesForm,
} from "../controllers/assessmentController.js";
import employeeAuth from "../middleware/employeeAuth.js";
import {
  nonAccountantGuard,
  writePermissionGuard,
} from "../middleware/roleGuard.js";

const assessmentRouter = express.Router();

// assessmentRouter.post("/neurological", auth, createNeurologicalForm);
assessmentRouter.post(
  "/neurological",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  createNeurologicalForm,
);
assessmentRouter.post(
  "/musculoskeletal",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  createMusculoskeletalForm,
);
assessmentRouter.post(
  "/obesity",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  createObesityForm,
);
assessmentRouter.post(
  "/pilates",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  createPilatesForm,
);

// get router
assessmentRouter.get(
  "/getneurological/:id",
  employeeAuth,
  nonAccountantGuard,
  getNeurologicalForm,
);
assessmentRouter.get(
  "/getmusculoskeletal/:id",
  employeeAuth,
  nonAccountantGuard,
  getMusculoskeletalForm,
);
assessmentRouter.get(
  "/getobesity/:id",
  employeeAuth,
  nonAccountantGuard,
  getObesityForm,
);
assessmentRouter.get(
  "/getpilates/:id",
  employeeAuth,
  nonAccountantGuard,
  getPilatesForm,
);

// update router
assessmentRouter.put(
  "/updateNeurological/:id",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  updateNeurologicalForm,
);
assessmentRouter.put(
  "/updateMusculoskeletal/:id",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  updateMusculoskeletalForm,
);
assessmentRouter.put(
  "/updateObesity/:id",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  updateObesityForm,
);
assessmentRouter.put(
  "/updatePilates/:id",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  updatePilatesForm,
);

export default assessmentRouter;
