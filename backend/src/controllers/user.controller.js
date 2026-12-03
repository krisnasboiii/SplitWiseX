import bcrypt from "bcryptjs";
import prisma from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { SELF_USER_SELECT } from "../utils/userSelect.js";
import {
  changePasswordSchema,
  updatePreferencesSchema,
  updateProfileSchema,
} from "../validators/user.validator.js";

function computeInitials(fullName) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export async function searchUsers(req, res, next) {
  try {
    const query = (req.query.q || "").trim().toLowerCase();
    const currentUserId = req.user.id;

    const whereClause = {
      id: { not: currentUserId },
    };

    if (query.length > 0) {
      whereClause.OR = [
        { fullName: { contains: query, mode: "insensitive" } },
        { username: { contains: query, mode: "insensitive" } },
        { email: { contains: query, mode: "insensitive" } },
      ];
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        fullName: true,
        username: true,
        email: true,
        avatarUrl: true,
        initials: true,
      },
      take: 10,
      orderBy: { fullName: "asc" },
    });

    return res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const currentUserId = req.user.id;
    const validated = updateProfileSchema.parse(req.body);

    const existingEmail = await prisma.user.findFirst({
      where: {
        email: validated.email,
        id: { not: currentUserId },
      },
    });

    if (existingEmail) {
      throw new AppError("This email address is already registered to another account.", 409, {
        field: "email",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: currentUserId },
      data: {
        fullName: validated.fullName,
        email: validated.email,
        phone: validated.phone ? validated.phone : null,
        initials: computeInitials(validated.fullName),
      },
      select: SELF_USER_SELECT,
    });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: { user: updatedUser },
    });
  } catch (error) {
    next(error);
  }
}

export async function updatePreferences(req, res, next) {
  try {
    const currentUserId = req.user.id;
    const validated = updatePreferencesSchema.parse(req.body);

    const updatedUser = await prisma.user.update({
      where: { id: currentUserId },
      data: validated,
      select: SELF_USER_SELECT,
    });

    return res.status(200).json({
      success: true,
      message: "Preferences saved successfully",
      data: { user: updatedUser },
    });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    const currentUserId = req.user.id;
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    if (currentPassword === newPassword) {
      throw new AppError("New password must be different from your current password.", 400);
    }

    const userRecord = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: { id: true, passwordHash: true },
    });

    if (!userRecord) {
      throw new AppError("User account not found.", 404);
    }

    const isMatch = await bcrypt.compare(currentPassword, userRecord.passwordHash);
    if (!isMatch) {
      throw new AppError("Your current password is incorrect.", 400);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: currentUserId },
      data: { passwordHash },
    });

    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function getPersonalExpenses(req, res, next) {
  try {
    const currentUserId = req.user.id;

    const expenses = await prisma.expense.findMany({
      where: {
        group: {
          members: { some: { userId: currentUserId } },
        },
        OR: [
          { paidByUserId: currentUserId },
          { splits: { some: { userId: currentUserId } } },
        ],
      },
      include: {
        group: { select: { id: true, name: true } },
        paidBy: { select: { id: true, fullName: true, username: true, initials: true } },
        splits: {
          where: { userId: currentUserId },
          select: { userId: true, amountPaise: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    let totalPaidPaise = 0;
    let totalSharePaise = 0;

    const items = expenses.map((exp) => {
      const paidPaise = exp.paidByUserId === currentUserId ? exp.amountPaise : 0;
      const mySharePaise = exp.splits[0]?.amountPaise ?? 0;
      totalPaidPaise += paidPaise;
      totalSharePaise += mySharePaise;
      return {
        id: exp.id,
        groupId: exp.groupId,
        groupName: exp.group.name,
        title: exp.title,
        amountPaise: exp.amountPaise,
        category: exp.category,
        splitType: exp.splitType,
        paidByUserId: exp.paidByUserId,
        paidBy: exp.paidBy,
        mySharePaise,
        personalDeltaPaise: paidPaise - mySharePaise,
        createdAt: exp.createdAt,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        totalPaidPaise,
        totalSharePaise,
        expenses: items,
      },
    });
  } catch (error) {
    next(error);
  }
}
