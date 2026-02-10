import { z } from "zod";

export function unionFrom(schemas: z.ZodTypeAny[]): z.ZodTypeAny {
  if (schemas.length === 1) {
    return schemas[0];
  }
  return z.union(schemas as [z.ZodTypeAny, z.ZodTypeAny, ...z.ZodTypeAny[]]);
}
