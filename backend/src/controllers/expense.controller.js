import prisma from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { computeValidatedSplits } from "../services/expenseSplit.service.js";
import { upsertExpenseSchema } from "../validators/expense.validator.js";

const SAFE_USER_SELECT = {
  id: true,
  fullName: true,
  username: true,
  email: true,
  initials: true,
  avatarUrl: true,
};

function formatRupees(paise) {
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function createExpense(req, res, next) {
  try {
    const { id: groupId } = req.params;
    const currentUserId = req.user.id;
    const validated = upsertExpenseSchema.parse(req.body);

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: { members: { include: { user: { select: SAFE_USER_SELECT } } } },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const memberIds = new Set(group.members.map((m) => m.userId));
    if (!memberIds.has(currentUserId)) {
      throw new AppError("You do not have permission to add expenses to this group.", 403);
    }

    if (!memberIds.has(validated.paidByUserId)) {
      throw new AppError("The selected payer must be a member of this group.", 400);
    }

    for (const pid of validated.participantIds) {
      if (!memberIds.has(pid)) {
        throw new AppError("Every expense participant must be a member of this group.", 400);
      }
    }

    const splits = computeValidatedSplits({
      amountPaise: validated.amountPaise,
      splitType: validated.splitType,
      participantIds: validated.participantIds,
      unequalPaiseMap: validated.unequalPaiseMap || {},
      percentageMap: validated.percentageMap || {},
    });

    const payerUser = group.members.find((m) => m.userId === validated.paidByUserId)?.user;

    const expense = await prisma.$transaction(async (tx) => {
      const created = await tx.expense.create({
        data: {
          groupId,
          paidByUserId: validated.paidByUserId,
          title: validated.title,
          amountPaise: validated.amountPaise,
          splitType: validated.splitType,
          category: validated.category,
          notes: validated.notes || null,
          splits: {
            create: splits.map((s) => ({
              userId: s.userId,
              amountPaise: s.amountPaise,
              percentage: s.percentage,
            })),
          },
        },
        include: {
          paidBy: { select: SAFE_USER_SELECT },
          splits: {
            include: { user: { select: SAFE_USER_SELECT } },
          },
        },
      });

      await tx.group.update({
        where: { id: groupId },
        data: { updatedAt: new Date() },
      });

      await tx.activity.create({
        data: {
          groupId,
          actorUserId: currentUserId,
          type: "EXPENSE_ADDED",
          title: `${req.user.fullName} added "${validated.title}"`,
          subtitle: `${payerUser?.fullName || "Member"} paid ${formatRupees(validated.amountPaise)} · ${validated.splitType} split among ${splits.length} members`,
          amountPaise: validated.amountPaise,
        },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      message: "Expense added successfully",
      data: { expense },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateExpense(req, res, next) {
  try {
    const { id: groupId, expenseId } = req.params;
    const currentUserId = req.user.id;
    const validated = upsertExpenseSchema.parse(req.body);

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: { members: true },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const actorMember = group.members.find((m) => m.userId === currentUserId);
    if (!actorMember) {
      throw new AppError("You do not have permission to access this group.", 403);
    }

    const existing = await prisma.expense.findFirst({
      where: { id: expenseId, groupId },
    });

    if (!existing) {
      throw new AppError("Expense not found in this group.", 404);
    }

    if (actorMember.role !== "ADMIN" && existing.paidByUserId !== currentUserId) {
      throw new AppError("Only the payer or a group admin can edit this expense.", 403);
    }

    const memberIds = new Set(group.members.map((m) => m.userId));
    if (!memberIds.has(validated.paidByUserId)) {
      throw new AppError("The selected payer must be a member of this group.", 400);
    }
    for (const pid of validated.participantIds) {
      if (!memberIds.has(pid)) {
        throw new AppError("Every expense participant must be a member of this group.", 400);
      }
    }

    const splits = computeValidatedSplits({
      amountPaise: validated.amountPaise,
      splitType: validated.splitType,
      participantIds: validated.participantIds,
      unequalPaiseMap: validated.unequalPaiseMap || {},
      percentageMap: validated.percentageMap || {},
    });

    const updated = await prisma.$transaction(async (tx) => {
      await tx.expenseSplit.deleteMany({ where: { expenseId } });

      const expense = await tx.expense.update({
        where: { id: expenseId },
        data: {
          paidByUserId: validated.paidByUserId,
          title: validated.title,
          amountPaise: validated.amountPaise,
          splitType: validated.splitType,
          category: validated.category,
          notes: validated.notes || null,
          splits: {
            create: splits.map((s) => ({
              userId: s.userId,
              amountPaise: s.amountPaise,
              percentage: s.percentage,
            })),
          },
        },
        include: {
          paidBy: { select: SAFE_USER_SELECT },
          splits: {
            include: { user: { select: SAFE_USER_SELECT } },
          },
        },
      });

      await tx.group.update({
        where: { id: groupId },
        data: { updatedAt: new Date() },
      });

      return expense;
    });

    return res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: { expense: updated },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const { id: groupId, expenseId } = req.params;
    const currentUserId = req.user.id;

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: { members: true },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const actorMember = group.members.find((m) => m.userId === currentUserId);
    if (!actorMember) {
      throw new AppError("You do not have permission to access this group.", 403);
    }

    const existing = await prisma.expense.findFirst({
      where: { id: expenseId, groupId },
    });

    if (!existing) {
      throw new AppError("Expense not found in this group.", 404);
    }

    if (actorMember.role !== "ADMIN" && existing.paidByUserId !== currentUserId) {
      throw new AppError("Only the payer or a group admin can delete this expense.", 403);
    }

    await prisma.$transaction(async (tx) => {
      await tx.expense.delete({ where: { id: expenseId } });
      await tx.group.update({
        where: { id: groupId },
        data: { updatedAt: new Date() },
      });
    });

    return res.status(200).json({
      success: true,
      message: `Expense "${existing.title}" deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}
