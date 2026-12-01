import prisma from "../config/db.js";

export async function searchUsers(req, res, next) {
  try {
    const query = (req.query.q || "").trim().toLowerCase();
    const currentUserId = req.user.id;

    const whereClause = {
      id: { not: currentUserId }, // Exclude logged-in user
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
      data: {
        users,
      },
    });
  } catch (error) {
    next(error);
  }
}
