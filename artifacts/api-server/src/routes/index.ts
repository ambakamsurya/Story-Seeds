import { Router, type IRouter } from "express";
import healthRouter from "./health";
import generateStoryRouter from "./generateStory";
import cloneVoiceRouter from "./cloneVoice";
import saveStoryRouter from "./saveStory";

const router: IRouter = Router();

router.use(healthRouter);
router.use(generateStoryRouter);
router.use(cloneVoiceRouter);
router.use(saveStoryRouter);

export default router;
