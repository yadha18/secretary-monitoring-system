import { z } from "zod";

import { dateStr } from "./common";

export const activitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((v) => [10, 20].includes(v))
    .default(10),
  from: dateStr.optional(),
  to: dateStr.optional(),
  module: z.enum(["action-tracker", "ams", "incoming"]).optional(),
});
export type ActivitiesQuery = z.infer<typeof activitiesQuerySchema>;
