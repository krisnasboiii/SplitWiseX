import prisma from "../config/db.js";
import { COOKIE_NAME, verifyToken } from "../utils/token.js";
import { SELF_USER_SELECT } from "../utils/userSelect.js";

export async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.[COOKIE_NAME];
    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required. Please log in.",
        },
      });
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "INVALID_TOKEN",
          message: "Your session has expired or is invalid. Please log in again.",
        },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: SELF_USER_SELECT,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: {
          code: "USER_NOT_FOUND",
          message: "User account no longer exists.",
        },
      });
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
