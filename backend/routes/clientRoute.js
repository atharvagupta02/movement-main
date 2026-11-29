import express from "express";
import {getNeurologicalClient , getMusculoskeletalClient , getObesityClient , getPilatesClient} from "../controllers/clientController.js";
import employeeAuth from "../middleware/employeeAuth.js";
import { nonAccountantGuard } from "../middleware/roleGuard.js";
const clientRouter = express.Router();

clientRouter.get("/getNeurologicalClient", employeeAuth, nonAccountantGuard, getNeurologicalClient);
clientRouter.get("/getMusculoskeletalClient", employeeAuth, nonAccountantGuard, getMusculoskeletalClient );
clientRouter.get("/getObesityClient", employeeAuth, nonAccountantGuard, getObesityClient );
clientRouter.get("/getPilatesClient", employeeAuth, nonAccountantGuard, getPilatesClient );

export default clientRouter;