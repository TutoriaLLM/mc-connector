import { z } from "zod";

import { BaseHeaderSchema } from "../../../types/common";

export const ChunkLoadedBodySchema = z.object({
  chunk: z.object({
    dimension: z.number(),
    x: z.number(),
    z: z.number(),
  }),
});

export const ChunkLoadedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("ChunkLoaded"),
});

export const ChunkLoadedMessageSchema = z.object({
  header: ChunkLoadedHeaderSchema,
  body: ChunkLoadedBodySchema,
});

export type ChunkLoadedMessage = z.infer<typeof ChunkLoadedMessageSchema>;
