import { z } from "@hono/zod-openapi";

export const statusCheckSchema = z.object({
  status: z.enum(["ok", "error"]),
});
