import * as z from "zod";

const budgetSchema = z.object({
  year: z.union([z.string(), z.number()]),
  categoryId: z.object({
    value: z.union([z.string(), z.number()]),
    label: z.string(),
  }),
  badgeId: z.object({
    value: z.union([z.string(), z.number()]),
    label: z.string(),
  }),
  amount: z.union([z.string(), z.number()]).refine(
    (value) => {
      const num = Number(value);
      return !isNaN(num) && num != 0 && isFinite(num);
    },
    {
      message: "Debe ser un número válido",
    },
  ),
  periodId: z.union([z.string(), z.number()]),
  isConsolidated: z.boolean().optional(),
  fxRateUsed: z
    .union([z.string(), z.number()])
    .optional()
    .refine(
      (value) => {
        if (value === undefined || value === null || value === "") return true;
        const num = Number(value);
        return !isNaN(num) && num > 0 && isFinite(num);
      },
      { message: "La tasa FX debe ser un número positivo" },
    ),
});

const validateNumeric = (value: string | number) => {
  const num = Number(value);
  return !isNaN(num) && num != 0 && isFinite(num);
};

const budgetParamsSchema = z.object({
  year: z.union([z.string(), z.number()]),
  categoryId: z.union([z.string(), z.number()]),
  badge_id: z.union([z.string(), z.number()]),
  amount: z.number().refine(validateNumeric, {
    message: "Debe ser un número válido",
  }),
  periodId: z.union([z.string(), z.number()]),
  isConsolidated: z.boolean().optional(),
  fxRateUsed: z
    .union([z.string(), z.number()])
    .optional()
    .refine(
      (value) => {
        if (value === undefined || value === null || value === "") return true;
        const num = Number(value);
        return !isNaN(num) && num > 0 && isFinite(num);
      },
      { message: "La tasa FX debe ser un número positivo" },
    ),
});

export type BudgetSchema = z.infer<typeof budgetSchema>;
export type BudgetParamsSchema = z.infer<typeof budgetParamsSchema>;

export { budgetSchema };
