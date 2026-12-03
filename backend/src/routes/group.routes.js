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
import {
  createExpense,
  updateExpense,
  deleteExpense,
} from "../controllers/expense.controller.js";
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

// Expense routes scoped to group
router.post("/:id/expenses", createExpense);
router.patch("/:id/expenses/:expenseId", updateExpense);
router.delete("/:id/expenses/:expenseId", deleteExpense);

export default router;
