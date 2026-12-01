import prisma from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { createGroupSchema } from "../validators/group.validator.js";

export async function getGroups(req, res, next) {
  try {
    const currentUserId = req.user.id;

    // Fetch groups where current user is a member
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
              select: { id: true, fullName: true, username: true, email: true, initials: true, avatarUrl: true },
            },
          },
        },
        _count: {
          select: { members: true, expenses: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      data: {
        groups,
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

    // Ensure current user is in member list
    const uniqueMemberIds = Array.from(new Set([currentUserId, ...validated.memberIds]));

    // Verify all member IDs exist in PostgreSQL
    const existingUsers = await prisma.user.findMany({
      where: { id: { in: uniqueMemberIds } },
      select: { id: true, fullName: true },
    });

    if (existingUsers.length !== uniqueMemberIds.length) {
      throw new AppError("One or more selected members are not registered in SplitWiseX.", 400);
    }

    // Execute atomic transaction: create Group + GroupMember records + Activity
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
              user: {
                select: { id: true, fullName: true, username: true, email: true, initials: true, avatarUrl: true },
              },
            },
          },
          _count: {
            select: { members: true, expenses: true },
          },
        },
      });

      // Record Activity
      await tx.activity.create({
        data: {
          groupId: group.id,
          actorUserId: currentUserId,
          type: "GROUP_CREATED",
          title: `You created "${group.name}"`,
          subtitle: `Added ${group.members.length} members to the group`,
        },
      });

      return group;
    });

    return res.status(201).json({
      success: true,
      message: "Group created successfully",
      data: {
        group: newGroup,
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
            user: {
              select: { id: true, fullName: true, username: true, email: true, initials: true, avatarUrl: true, phone: true },
            },
          },
          orderBy: { role: "asc" },
        },
        _count: {
          select: { members: true, expenses: true, settlements: true },
        },
      },
    });

    if (!group) {
      throw new AppError("Group not found.", 404);
    }

    // Check authorization: current user must be a member
    const isMember = group.members.some((m) => m.userId === currentUserId);
    if (!isMember) {
      throw new AppError("You do not have permission to access this group.", 403);
    }

    return res.status(200).json({
      success: true,
      data: {
        group,
      },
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

    // Check if current user is admin/creator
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
