import { Router } from "express";
import {
  getGroups,
  createGroup,
  getGroupById,
  updateGroup,
  addGroupMembers,
  removeGroupMember,
  deleteGroup,
} from "../controllers/group.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", getGroups);
router.post("/", createGroup);
router.get("/:id", getGroupById);
router.patch("/:id", updateGroup);
router.delete("/:id", deleteGroup);
router.post("/:id/members", addGroupMembers);
router.delete("/:id/members/:userId", removeGroupMember);

export default router;
