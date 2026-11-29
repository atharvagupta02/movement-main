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
import { nonAccountantGuard } from "../middleware/roleGuard.js";

const assessmentRouter = express.Router();

// assessmentRouter.post("/neurological", auth, createNeurologicalForm);
assessmentRouter.post("/neurological", employeeAuth, nonAccountantGuard, createNeurologicalForm);
assessmentRouter.post("/musculoskeletal", employeeAuth, nonAccountantGuard, createMusculoskeletalForm);
assessmentRouter.post("/obesity", employeeAuth, nonAccountantGuard, createObesityForm);
assessmentRouter.post("/pilates", employeeAuth, nonAccountantGuard, createPilatesForm);

// get router
assessmentRouter.get("/getneurological/:id", employeeAuth, nonAccountantGuard, getNeurologicalForm);
assessmentRouter.get("/getmusculoskeletal/:id", employeeAuth, nonAccountantGuard, getMusculoskeletalForm);
assessmentRouter.get("/getobesity/:id", employeeAuth, nonAccountantGuard, getObesityForm);
assessmentRouter.get("/getpilates/:id", employeeAuth, nonAccountantGuard, getPilatesForm);

// update router
assessmentRouter.put("/updateNeurological/:id", employeeAuth, nonAccountantGuard, updateNeurologicalForm);
assessmentRouter.put("/updateMusculoskeletal/:id", employeeAuth, nonAccountantGuard, updateMusculoskeletalForm);
assessmentRouter.put("/updateObesity/:id", employeeAuth, nonAccountantGuard, updateObesityForm);
assessmentRouter.put("/updatePilates/:id", employeeAuth, nonAccountantGuard, updatePilatesForm);

export default assessmentRouter;
