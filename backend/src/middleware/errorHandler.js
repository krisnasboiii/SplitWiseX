import { ZodError } from "zod";

export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Cannot ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(err, req, res, next) {
  // 1. Zod Validation Errors
  if (err instanceof ZodError) {
    const formattedErrors = err.errors.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    }));
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        details: formattedErrors,
      },
    });
  }

  // 2. Prisma Known Errors
  if (err.code === "P2002") {
    const target = err.meta?.target ? err.meta.target.join(", ") : "field";
    return res.status(409).json({
      success: false,
      error: {
        code: "DUPLICATE_RESOURCE",
        message: `A record with this ${target} already exists.`,
      },
    });
  }

  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      error: {
        code: "RECORD_NOT_FOUND",
        message: "The requested resource could not be found.",
      },
    });
  }

  // 3. Operational AppErrors
  if (err.isOperational) {
    return res.status(err.statusCode || 400).json({
      success: false,
      error: {
        code: err.code || "BAD_REQUEST",
        message: err.message,
        details: err.details || null,
      },
    });
  }

  // 4. Fallback Generic 500
  console.error("Unhandled Error:", err);
  const isDev = process.env.NODE_ENV === "development";
  return res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred. Please try again later.",
      ...(isDev ? { stack: err.stack, originalMessage: err.message } : {}),
    },
  });
}
