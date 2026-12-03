import { z } from "zod";

export const createGroupSchema = z.object({
  name: z
    .string({ required_error: "Group name is required" })
    .trim()
    .min(2, "Group name must be at least 2 characters")
    .max(60, "Group name cannot exceed 60 characters"),
  description: z.string().trim().max(200, "Description cannot exceed 200 characters").optional(),
  memberIds: z
    .array(z.string().cuid({ message: "Invalid member ID format" }))
    .min(1, "Select at least one member to share expenses with"),
});

export const updateGroupSchema = z.object({
  name: z
    .string({ required_error: "Group name is required" })
    .trim()
    .min(2, "Group name must be at least 2 characters")
    .max(60, "Group name cannot exceed 60 characters"),
  description: z.string().trim().max(200, "Description cannot exceed 200 characters").optional().nullable(),
});

export const addMembersSchema = z.object({
  memberIds: z
    .array(z.string().cuid({ message: "Invalid member ID format" }))
    .min(1, "Select at least one registered user to add"),
});
