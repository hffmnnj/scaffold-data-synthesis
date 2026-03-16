import { z } from "zod";

export const StartGenerationSchema = z.object({
  datasetId: z.string().uuid(),
  concurrencyOverride: z.number().int().min(1).max(10).optional(),
});
