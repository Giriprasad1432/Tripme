import { z } from "zod";

export const expenseCategoryEnum = z.enum([
  "TRANSPORT",
  "ACCOMMODATION",
  "FOOD",
  "ACTIVITIES",
  "SHOPPING",
  "OTHER",
]);

export const createExpenseSchema = z.object({
  tripId: z.string().min(1, "Trip ID is required"),
  category: expenseCategoryEnum.default("OTHER"),
  amount: z.coerce.number().positive("Amount must be greater than zero").max(100000000),
  description: z.string().min(1, "Description is required").max(250),
  spentAt: z.coerce.date().optional(),
});

export const updateExpenseSchema = z.object({
  category: expenseCategoryEnum.optional(),
  amount: z.coerce.number().positive("Amount must be greater than zero").max(100000000).optional(),
  description: z.string().min(1).max(250).optional(),
  spentAt: z.coerce.date().optional(),
});
