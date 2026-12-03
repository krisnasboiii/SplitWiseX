import prisma from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { computeGroupBalances } from "../services/balance.service.js";
import { createSettlementSchema } from "../validators/settlement.validator.js";

const SAFE_USER_SELECT = {
  id: true,
  fullName: true,
  username: true,
  email: true,
  initials: true,
  avatarUrl: true,
};

const METHOD_LABELS = {
  UPI: "UPI",
  BANK_TRANSFER: "Bank Transfer",
  CASH: "Cash",
  CARD: "Card",
};

function formatRupees(paise) {
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function getSettlements(req, res, next) {
  try {
    const { id: groupId } = req.params;
    const currentUserId = req.user.id;

    const membership = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId: currentUserId },
      },
    });

    if (!membership) {
      throw new AppError("You do not have permission to access this group.", 403);
    }

    const settlements = await prisma.settlement.findMany({
      where: { groupId },
      include: {
        fromUser: { select: SAFE_USER_SELECT },
        toUser: { select: SAFE_USER_SELECT },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      data: { settlements },
    });
  } catch (error) {
    next(error);
  }
}

export async function createSettlement(req, res, next) {
  try {
    const { id: groupId } = req.params;
    const currentUserId = req.user.id;
    const validated = createSettlementSchema.parse(req.body);

    if (validated.fromUserId === validated.toUserId) {
      throw new AppError("Payer and receiver must be two different group members.", 400);
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        members: { include: { user: { select: SAFE_USER_SELECT } } },
        expenses: { include: { splits: true } },
        settlements: true,
      },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const membersById = Object.fromEntries(group.members.map((m) => [m.userId, m]));
    if (!membersById[currentUserId]) {
      throw new AppError("You do not have permission to record settlements in this group.", 403);
    }

    const fromMember = membersById[validated.fromUserId];
    const toMember = membersById[validated.toUserId];
    if (!fromMember || !toMember) {
      throw new AppError("Both payer and receiver must be current members of this group.", 400);
    }

    // Backend-authoritative debt validation
    const { memberBalances } = computeGroupBalances({
      memberIds: group.members.map((m) => m.userId),
      expenses: group.expenses,
      settlements: group.settlements,
    });

    const fromBalance = memberBalances.find((m) => m.userId === validated.fromUserId);
    const toBalance = memberBalances.find((m) => m.userId === validated.toUserId);

    const fromOwedPaise = fromBalance && fromBalance.netBalancePaise < 0 ? -fromBalance.netBalancePaise : 0;
    const toOwedPaise = toBalance && toBalance.netBalancePaise > 0 ? toBalance.netBalancePaise : 0;
    const maxValidPaise = Math.min(fromOwedPaise, toOwedPaise);

    if (maxValidPaise === 0) {
      throw new AppError(
        `${fromMember.user.fullName} does not have an outstanding debt to settle with ${toMember.user.fullName}.`,
        400
      );
    }

    if (validated.amountPaise > maxValidPaise) {
      throw new AppError(
        `Settlement amount cannot exceed the outstanding valid balance of ${formatRupees(maxValidPaise)}.`,
        400
      );
    }

    const methodLabel = METHOD_LABELS[validated.method] || validated.method;

    const settlement = await prisma.$transaction(async (tx) => {
      const created = await tx.settlement.create({
        data: {
          groupId,
          fromUserId: validated.fromUserId,
          toUserId: validated.toUserId,
          amountPaise: validated.amountPaise,
          method: validated.method,
          note: validated.note || null,
        },
        include: {
          fromUser: { select: SAFE_USER_SELECT },
          toUser: { select: SAFE_USER_SELECT },
        },
      });

      await tx.group.update({
        where: { id: groupId },
        data: { updatedAt: new Date() },
      });

      const notePart = validated.note ? ` · ${validated.note}` : "";
      await tx.activity.create({
        data: {
          groupId,
          actorUserId: currentUserId,
          type: "SETTLEMENT_COMPLETED",
          title: `${fromMember.user.fullName} settled ${formatRupees(validated.amountPaise)} with ${toMember.user.fullName}`,
          subtitle: `Via ${methodLabel}${notePart}`,
          amountPaise: validated.amountPaise,
        },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      message: "Settlement recorded successfully",
      data: { settlement },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteSettlement(req, res, next) {
  try {
    const { id: groupId, settlementId } = req.params;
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

    const existing = await prisma.settlement.findFirst({
      where: { id: settlementId, groupId },
    });

    if (!existing) {
      throw new AppError("Settlement record not found in this group.", 404);
    }

    if (
      actorMember.role !== "ADMIN" &&
      existing.fromUserId !== currentUserId &&
      existing.toUserId !== currentUserId
    ) {
      throw new AppError("Only an involved party or group admin can remove this settlement.", 403);
    }

    await prisma.$transaction(async (tx) => {
      await tx.settlement.delete({ where: { id: settlementId } });
      await tx.group.update({
        where: { id: groupId },
        data: { updatedAt: new Date() },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Settlement entry removed successfully.",
    });
  } catch (error) {
    next(error);
  }
}
