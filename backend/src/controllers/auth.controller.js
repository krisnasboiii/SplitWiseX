import bcrypt from "bcryptjs";
import prisma from "../config/db.js";
import { AppError } from "../middleware/errorHandler.js";
import { generateToken, setAuthCookie, clearAuthCookie } from "../utils/token.js";
import { SELF_USER_SELECT } from "../utils/userSelect.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";

function getInitials(fullName) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export async function register(req, res, next) {
  try {
    const validatedData = registerSchema.parse(req.body);

    const existingEmail = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });
    if (existingEmail) {
      throw new AppError("An account with this email address already exists.", 409, {
        field: "email",
      });
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username: validatedData.username },
    });
    if (existingUsername) {
      throw new AppError("This username is already taken. Please choose another.", 409, {
        field: "username",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(validatedData.password, salt);
    const initials = getInitials(validatedData.fullName);

    const newUser = await prisma.user.create({
      data: {
        fullName: validatedData.fullName,
        username: validatedData.username,
        email: validatedData.email,
        passwordHash,
        initials,
        phone: validatedData.phone || null,
      },
      select: SELF_USER_SELECT,
    });

    const token = generateToken(newUser.id);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: {
        user: newUser,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    if (!user) {
      throw new AppError("Invalid credentials. Please check your username/email and password.", 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("Invalid credentials. Please check your username/email and password.", 401);
    }

    const token = generateToken(user.id);
    setAuthCookie(res, token);

    const { passwordHash: _omitted, ...safeUser } = user;

    return res.status(200).json({
      success: true,
      message: "Logged in successfully",
      data: {
        user: safeUser,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    clearAuthCookie(res);
    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
}
