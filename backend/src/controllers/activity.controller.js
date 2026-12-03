import prisma from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";

const SAFE_USER_SELECT = {
  id: true,
  fullName: true,
  username: true,
  initials: true,
  avatarUrl: true,
};

const FILTER_MAP = {
  expenses: ["EXPENSE_ADDED"],
  settlements: ["SETTLEMENT_COMPLETED"],
  groups: ["GROUP_CREATED", "MEMBER_ADDED"],
};

export async function getActivityFeed(req, res, next) {
  try {
    const currentUserId = req.user.id;
    const filter = String(req.query.filter || "all").toLowerCase();
    const groupId = req.query.groupId ? String(req.query.groupId) : null;
    const parsedLimit = Number.parseInt(String(req.query.limit || "50"), 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 50;

    if (groupId) {
      const membership = await prisma.groupMember.findUnique({
        where: { groupId_userId: { groupId, userId: currentUserId } },
      });
      if (!membership) {
        throw new AppError("You do not have permission to view activity for this group.", 403);
      }
    }

    const where = {
      group: {
        members: {
          some: { userId: currentUserId },
        },
      },
      ...(groupId ? { groupId } : {}),
      ...(FILTER_MAP[filter] ? { type: { in: FILTER_MAP[filter] } } : {}),
    };

    const activities = await prisma.activity.findMany({
      where,
      include: {
        actor: { select: SAFE_USER_SELECT },
        group: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return res.status(200).json({
      success: true,
      data: {
        activities,
      },
    });
  } catch (error) {
    next(error);
  }
}
