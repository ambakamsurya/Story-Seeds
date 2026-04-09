import { Router, type IRouter } from "express";
import healthRouter from "./health";
import generateStoryRouter from "./generateStory";

const router: IRouter = Router();

router.use(healthRouter);
router.use(generateStoryRouter);

export default router;
