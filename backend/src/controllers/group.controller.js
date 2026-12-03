import prisma from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { computeGroupBalances, simplifyGroupDebts } from "../services/balance.service.js";
import {
  addMembersSchema,
  createGroupSchema,
  updateGroupSchema,
} from "../validators/group.validator.js";

const SAFE_USER_SELECT = {
  id: true,
  fullName: true,
  username: true,
  email: true,
  initials: true,
  avatarUrl: true,
  phone: true,
};

export async function getGroups(req, res, next) {
  try {
    const currentUserId = req.user.id;

    const groups = await prisma.group.findMany({
      where: {
        members: {
          some: { userId: currentUserId },
        },
      },
      include: {
        creator: {
          select: { id: true, fullName: true, username: true, initials: true },
        },
        members: {
          include: {
            user: {
              select: SAFE_USER_SELECT,
            },
          },
        },
        expenses: {
          select: {
            id: true,
            paidByUserId: true,
            amountPaise: true,
            splits: {
              select: { userId: true, amountPaise: true },
            },
          },
        },
        settlements: {
          select: {
            id: true,
            fromUserId: true,
            toUserId: true,
            amountPaise: true,
          },
        },
        _count: {
          select: { members: true, expenses: true, settlements: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    let overallNetBalancePaise = 0;
    let totalOwedToUserPaise = 0;
    let totalUserOwesPaise = 0;

    const enrichedGroups = groups.map((g) => {
      const memberIds = g.members.map((m) => m.userId);
      const { totalGroupExpensesPaise, memberBalances } = computeGroupBalances({
        memberIds,
        expenses: g.expenses,
        settlements: g.settlements,
      });

      const myRecord = memberBalances.find((m) => m.userId === currentUserId) || {
        totalPaidPaise: 0,
        totalSharePaise: 0,
        netBalancePaise: 0,
      };

      overallNetBalancePaise += myRecord.netBalancePaise;
      if (myRecord.netBalancePaise > 0) {
        totalOwedToUserPaise += myRecord.netBalancePaise;
      } else if (myRecord.netBalancePaise < 0) {
        totalUserOwesPaise += -myRecord.netBalancePaise;
      }

      const { expenses, settlements, ...groupBase } = g;
      return {
        ...groupBase,
        totalExpensesPaise: totalGroupExpensesPaise,
        myNetBalancePaise: myRecord.netBalancePaise,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        groups: enrichedGroups,
        dashboardSummary: {
          overallNetBalancePaise,
          totalOwedToUserPaise,
          totalUserOwesPaise,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function createGroup(req, res, next) {
  try {
    const currentUserId = req.user.id;
    const validated = createGroupSchema.parse(req.body);

    const uniqueMemberIds = Array.from(new Set([currentUserId, ...validated.memberIds]));

    const existingUsers = await prisma.user.findMany({
      where: { id: { in: uniqueMemberIds } },
      select: { id: true, fullName: true },
    });

    if (existingUsers.length !== uniqueMemberIds.length) {
      throw new AppError("One or more selected members are not registered in SplitWiseX.", 400);
    }

    const newGroup = await prisma.$transaction(async (tx) => {
      const group = await tx.group.create({
        data: {
          name: validated.name,
          description: validated.description || null,
          createdByUserId: currentUserId,
          members: {
            create: uniqueMemberIds.map((userId) => ({
              userId,
              role: userId === currentUserId ? "ADMIN" : "MEMBER",
            })),
          },
        },
        include: {
          members: {
            include: {
              user: { select: SAFE_USER_SELECT },
            },
          },
          _count: {
            select: { members: true, expenses: true, settlements: true },
          },
        },
      });

      await tx.activity.create({
        data: {
          groupId: group.id,
          actorUserId: currentUserId,
          type: "GROUP_CREATED",
          title: `${req.user.fullName} created "${group.name}"`,
          subtitle: `Added ${group.members.length} members to the group`,
        },
      });

      return group;
    });

    return res.status(201).json({
      success: true,
      message: "Group created successfully",
      data: {
        group: {
          ...newGroup,
          totalExpensesPaise: 0,
          myNetBalancePaise: 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getGroupById(req, res, next) {
  try {
    const { id } = req.params;
    const currentUserId = req.user.id;

    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        creator: {
          select: { id: true, fullName: true, username: true, initials: true },
        },
        members: {
          include: {
            user: { select: SAFE_USER_SELECT },
          },
          orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
        },
        expenses: {
          include: {
            paidBy: { select: SAFE_USER_SELECT },
            splits: {
              include: {
                user: { select: SAFE_USER_SELECT },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        settlements: {
          include: {
            fromUser: { select: SAFE_USER_SELECT },
            toUser: { select: SAFE_USER_SELECT },
          },
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { members: true, expenses: true, settlements: true },
        },
      },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const isMember = group.members.some((m) => m.userId === currentUserId);
    if (!isMember) {
      throw new AppError("You do not have permission to access this group.", 403);
    }

    const memberIds = group.members.map((m) => m.userId);
    const membersByUserId = Object.fromEntries(group.members.map((m) => [m.userId, m]));

    const { totalGroupExpensesPaise, memberBalances } = computeGroupBalances({
      memberIds,
      expenses: group.expenses,
      settlements: group.settlements,
    });

    const simplifiedDebtsRaw = simplifyGroupDebts(memberBalances);

    // Enrich balances and simplified debts with user metadata
    const enrichedMemberBalances = memberBalances.map((b) => ({
      ...b,
      role: membersByUserId[b.userId]?.role || "MEMBER",
      user: membersByUserId[b.userId]?.user || null,
    }));

    const simplifiedDebts = simplifiedDebtsRaw.map((d) => ({
      ...d,
      fromUser: membersByUserId[d.fromUserId]?.user || null,
      toUser: membersByUserId[d.toUserId]?.user || null,
    }));

    const myBalance = enrichedMemberBalances.find((m) => m.userId === currentUserId) || {
      userId: currentUserId,
      totalPaidPaise: 0,
      totalSharePaise: 0,
      netBalancePaise: 0,
      role: "MEMBER",
      user: req.user,
    };

    const { expenses, settlements, ...groupInfo } = group;

    return res.status(200).json({
      success: true,
      data: {
        group: groupInfo,
        summary: {
          totalGroupExpensesPaise,
          expenseCount: expenses.length,
          settlementCount: settlements.length,
          myBalance,
        },
        memberBalances: enrichedMemberBalances,
        simplifiedDebts,
        expenses,
        settlements,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateGroup(req, res, next) {
  try {
    const { id } = req.params;
    const currentUserId = req.user.id;
    const validated = updateGroupSchema.parse(req.body);

    const group = await prisma.group.findUnique({
      where: { id },
      include: { members: true },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const memberRecord = group.members.find((m) => m.userId === currentUserId);
    if (!memberRecord) {
      throw new AppError("You do not have permission to access this group.", 403);
    }
    if (memberRecord.role !== "ADMIN") {
      throw new AppError("Only group admins can update group settings.", 403);
    }

    const updatedGroup = await prisma.group.update({
      where: { id },
      data: {
        name: validated.name,
        description: validated.description ? validated.description : null,
      },
      include: {
        members: { include: { user: { select: SAFE_USER_SELECT } } },
        _count: { select: { members: true, expenses: true, settlements: true } },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Group settings updated successfully",
      data: {
        group: updatedGroup,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function addGroupMembers(req, res, next) {
  try {
    const { id } = req.params;
    const currentUserId = req.user.id;
    const validated = addMembersSchema.parse(req.body);

    const group = await prisma.group.findUnique({
      where: { id },
      include: { members: true },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const memberRecord = group.members.find((m) => m.userId === currentUserId);
    if (!memberRecord) {
      throw new AppError("You do not have permission to access this group.", 403);
    }
    if (memberRecord.role !== "ADMIN") {
      throw new AppError("Only group admins can add members.", 403);
    }

    const existingMemberIds = new Set(group.members.map((m) => m.userId));
    const newMemberIds = Array.from(new Set(validated.memberIds)).filter(
      (uid) => !existingMemberIds.has(uid)
    );

    if (newMemberIds.length === 0) {
      throw new AppError("All selected users are already members of this group.", 400);
    }

    const validUsers = await prisma.user.findMany({
      where: { id: { in: newMemberIds } },
      select: SAFE_USER_SELECT,
    });

    if (validUsers.length !== newMemberIds.length) {
      throw new AppError("One or more selected users do not exist.", 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.groupMember.createMany({
        data: newMemberIds.map((userId) => ({
          groupId: id,
          userId,
          role: "MEMBER",
        })),
        skipDuplicates: true,
      });

      const namesList = validUsers.map((u) => u.fullName).join(", ");
      await tx.activity.create({
        data: {
          groupId: id,
          actorUserId: currentUserId,
          type: "MEMBER_ADDED",
          title: `${req.user.fullName} added ${namesList}`,
          subtitle: `Joined "${group.name}" as registered member${validUsers.length > 1 ? "s" : ""}`,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: `Added ${validUsers.length} member${validUsers.length > 1 ? "s" : ""} to the group.`,
    });
  } catch (error) {
    next(error);
  }
}

export async function removeGroupMember(req, res, next) {
  try {
    const { id, userId: targetUserId } = req.params;
    const currentUserId = req.user.id;

    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        members: true,
        expenses: { include: { splits: true } },
        settlements: true,
      },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const actorMember = group.members.find((m) => m.userId === currentUserId);
    if (!actorMember) {
      throw new AppError("You do not have permission to access this group.", 403);
    }

    const targetMember = group.members.find((m) => m.userId === targetUserId);
    if (!targetMember) {
      throw new AppError("Member not found in this group.", 404);
    }

    // Only admin can remove others; any member can leave themselves (unless creator/last admin)
    if (targetUserId !== currentUserId && actorMember.role !== "ADMIN") {
      throw new AppError("Only group admins can remove other members.", 403);
    }

    if (targetUserId === group.createdByUserId) {
      throw new AppError("The group creator cannot be removed. Delete the group instead.", 400);
    }

    // Check target member's net balance
    const { memberBalances } = computeGroupBalances({
      memberIds: group.members.map((m) => m.userId),
      expenses: group.expenses,
      settlements: group.settlements,
    });
    const targetBalance = memberBalances.find((m) => m.userId === targetUserId);

    if (targetBalance && targetBalance.netBalancePaise !== 0) {
      throw new AppError(
        "Cannot remove a member with an unsettled balance. Please settle up first.",
        400
      );
    }

    await prisma.groupMember.delete({
      where: {
        groupId_userId: {
          groupId: id,
          userId: targetUserId,
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Member removed from group successfully.",
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteGroup(req, res, next) {
  try {
    const { id } = req.params;
    const currentUserId = req.user.id;

    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        members: true,
      },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    const memberRecord = group.members.find((m) => m.userId === currentUserId);
    if (!memberRecord || memberRecord.role !== "ADMIN") {
      throw new AppError("Only group admins can delete this group.", 403);
    }

    await prisma.group.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: `Group "${group.name}" was deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
}
