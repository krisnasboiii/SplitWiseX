import { Router } from "express";
import {
  searchUsers,
  updateProfile,
  updatePreferences,
  changePassword,
  getPersonalExpenses,
} from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/search", searchUsers);
router.get("/expenses", getPersonalExpenses);
router.patch("/profile", updateProfile);
router.patch("/preferences", updatePreferences);
router.patch("/password", changePassword);

export default router;
