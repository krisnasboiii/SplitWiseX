import { z } from "zod";

export const upsertExpenseSchema = z.object({
  title: z
    .string({ required_error: "Expense title is required" })
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(100, "Title cannot exceed 100 characters"),
  amountPaise: z
    .number({ required_error: "Amount is required" })
    .int("Amount must be an integer in paise")
    .positive("Amount must be greater than ₹0.00")
    .max(1000000000, "Amount exceeds supported transaction limit"),
  paidByUserId: z.string().cuid({ message: "Invalid payer user ID" }),
  splitType: z.enum(["EQUAL", "UNEQUAL", "PERCENTAGE"]),
  category: z
    .enum(["DINING", "STAY", "TRANSPORT", "GROCERIES", "UTILITIES", "TICKETS", "GENERAL"])
    .default("GENERAL"),
  notes: z.string().trim().max(300, "Notes cannot exceed 300 characters").optional().nullable(),
  participantIds: z
    .array(z.string().cuid({ message: "Invalid participant ID" }))
    .min(1, "Select at least one participant"),
  unequalPaiseMap: z.record(z.string(), z.number().int().nonnegative()).optional(),
  percentageMap: z.record(z.string(), z.number().min(0).max(100)).optional(),
});
