import { Router, type IRouter } from "express";
import healthRouter from "./health";
import roomvisionRouter from "./roomvision";

const router: IRouter = Router();

router.use(healthRouter);
router.use(roomvisionRouter);

export default router;
