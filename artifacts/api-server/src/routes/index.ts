import { Router, type IRouter } from "express";
import healthRouter from "./health";
import generateStoryRouter from "./generateStory";
import cloneVoiceRouter from "./cloneVoice";
import saveStoryRouter from "./saveStory";
import previewVoiceRouter from "./previewVoice";

const router: IRouter = Router();

router.use(healthRouter);
router.use(generateStoryRouter);
router.use(cloneVoiceRouter);
router.use(saveStoryRouter);
router.use(previewVoiceRouter);

export default router;
