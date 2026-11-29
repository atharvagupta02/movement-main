import express from "express";
import auth from "../middleware/auth.js";
import employeeAuth from "../middleware/employeeAuth.js";
import {
  writePermissionGuard,
  deletePermissionGuard,
  nonAccountantGuard,
} from "../middleware/roleGuard.js";
import {
  createEnquiry,
  getEnquiry,
  getPersonalDetails,
  deleteEnquiryById,
  getPatientAttendanceEnquiry,
  updatedEnquiry,
} from "../controllers/enquiryController.js";

const enquiryRouter = express.Router();

enquiryRouter.post("/createEnquiry", employeeAuth, nonAccountantGuard, writePermissionGuard, createEnquiry);
enquiryRouter.get("/getEnquiry", employeeAuth, nonAccountantGuard, getEnquiry);
enquiryRouter.get("/getPatientAttendanceEnquiry", employeeAuth, nonAccountantGuard, getPatientAttendanceEnquiry);
enquiryRouter.get("/getPersonalDetails", auth, getPersonalDetails);
enquiryRouter.put("/updateEnquiry/:id", employeeAuth, nonAccountantGuard, writePermissionGuard, updatedEnquiry);
enquiryRouter.put("/updatedEnquiry/:id", employeeAuth, nonAccountantGuard, writePermissionGuard, updatedEnquiry);
enquiryRouter.delete("/deleteEnquiryById/:id", employeeAuth, nonAccountantGuard, deletePermissionGuard, deleteEnquiryById);

export default enquiryRouter;
