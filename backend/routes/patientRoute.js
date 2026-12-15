import express from "express";
import {
  createPatient,
  getAllPatient,
  getPatientById,
  updatedPatientStatus,
  addDoctorSuggestion,
  assignEmployeesToPatient,
  getActiveDoctors,
  changeDoctor,
} from "../controllers/patientController.js";

import employeeAuth from "../middleware/employeeAuth.js";

import {
  writePermissionGuard,
  editPermissionGuard,
  nonAccountantGuard,
} from "../middleware/roleGuard.js";

const patientRouter = express.Router();

patientRouter.post(
  "/createPatient",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  createPatient,
);

patientRouter.get(
  "/getAllPatient",
  employeeAuth,
  nonAccountantGuard,
  getAllPatient,
);

patientRouter.get(
  "/getPatientById/:id",
  employeeAuth,
  nonAccountantGuard,
  getPatientById,
);

patientRouter.put(
  "/updatePatientStatus",
  employeeAuth,
  nonAccountantGuard,
  editPermissionGuard,
  updatedPatientStatus,
);

patientRouter.post(
  "/addDoctorSuggestion/:id",
  employeeAuth,
  nonAccountantGuard,
  writePermissionGuard,
  addDoctorSuggestion,
);

patientRouter.put(
  "/assignEmployees",
  employeeAuth,
  writePermissionGuard,
  assignEmployeesToPatient,
);

patientRouter.get("/getActiveDoctors", employeeAuth, getActiveDoctors);

patientRouter.put("/changeDoctor", employeeAuth, changeDoctor);
export default patientRouter;
