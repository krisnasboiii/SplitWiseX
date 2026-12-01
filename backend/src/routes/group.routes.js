import { Router } from "express";
import { getGroups, createGroup, getGroupById, deleteGroup } from "../controllers/group.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", getGroups);
router.post("/", createGroup);
router.get("/:id", getGroupById);
router.delete("/:id", deleteGroup);

export default router;
