import { Router } from "express";
import { getActivityFeed } from "../controllers/activity.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", getActivityFeed);

export default router;
