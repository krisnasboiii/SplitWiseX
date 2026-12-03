import { z } from "zod";

export const createSettlementSchema = z.object({
  fromUserId: z.string().cuid({ message: "Invalid payer user ID" }),
  toUserId: z.string().cuid({ message: "Invalid receiver user ID" }),
  amountPaise: z
    .number({ required_error: "Settlement amount is required" })
    .int("Amount must be an integer in paise")
    .positive("Settlement amount must be greater than ₹0.00")
    .max(1000000000, "Amount exceeds supported limit"),
  method: z.enum(["UPI", "BANK_TRANSFER", "CASH", "CARD"]).default("UPI"),
  note: z.string().trim().max(250, "Note cannot exceed 250 characters").optional().nullable(),
});
