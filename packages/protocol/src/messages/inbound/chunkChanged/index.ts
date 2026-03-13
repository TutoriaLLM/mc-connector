import { z } from "zod";

import { BaseHeaderSchema } from "../../../types/common";

export const ChunkChangedBodySchema = z.object({
  chunk: z.object({
    dimension: z.number(),
    x: z.number(),
    z: z.number(),
  }),
});

export const ChunkChangedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("ChunkChanged"),
});

export const ChunkChangedMessageSchema = z.object({
  header: ChunkChangedHeaderSchema,
  body: ChunkChangedBodySchema,
});

export type ChunkChangedMessage = z.infer<typeof ChunkChangedMessageSchema>;
