import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const PlayerTransformBodySchema = z.object({
  player: PlayerSchema,
});

export const PlayerTransformHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("PlayerTransform"),
});

export const PlayerTransformMessageSchema = z.object({
  header: PlayerTransformHeaderSchema,
  body: PlayerTransformBodySchema,
});

export type PlayerTransformMessage = z.infer<
  typeof PlayerTransformMessageSchema
>;
