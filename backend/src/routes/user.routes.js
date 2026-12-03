import { Router } from "express";
import {
  searchUsers,
  updateProfile,
  updatePreferences,
  changePassword,
  getPersonalExpenses,
} from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { authRateLimiter } from "../middleware/rateLimit.js";

const router = Router();

router.use(requireAuth);

router.get("/search", searchUsers);
router.get("/expenses", getPersonalExpenses);
router.patch("/profile", updateProfile);
router.patch("/preferences", updatePreferences);
router.patch("/password", authRateLimiter, changePassword);

export default router;
