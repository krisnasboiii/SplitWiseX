import { z } from "zod";

export const updateProfileSchema = z.object({
  fullName: z
    .string({ required_error: "Full name is required" })
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(60, "Full name cannot exceed 60 characters"),
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  phone: z.string().trim().max(30, "Phone number is too long").optional().nullable(),
});

export const updatePreferencesSchema = z.object({
  currencySymbol: z.enum(["₹", "$", "€", "£"]).optional(),
  contrastMode: z.enum(["standard", "high"]).optional(),
  density: z.enum(["comfortable", "compact"]).optional(),
  notifExpenseAdded: z.boolean().optional(),
  notifSettlementReceived: z.boolean().optional(),
  notifGroupInvitations: z.boolean().optional(),
  notifWeeklySummary: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ required_error: "Current password is required" })
    .min(1, "Enter your current password"),
  newPassword: z
    .string({ required_error: "New password is required" })
    .min(6, "New password must be at least 6 characters long")
    .max(100, "Password is too long"),
});
