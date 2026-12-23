import { z } from "zod";

const healthStatusSchema = z.enum(["ok", "error"]);

export const healthResponseSchema = z.object({
  status: healthStatusSchema,
  db: healthStatusSchema,
  redis: healthStatusSchema,
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
