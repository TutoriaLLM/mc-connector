import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const PlayerJoinBodySchema = z.object({
  player: PlayerSchema,
});

export const PlayerJoinHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("PlayerJoin"),
});

export const PlayerJoinMessageSchema = z.object({
  header: PlayerJoinHeaderSchema,
  body: PlayerJoinBodySchema,
});

export type PlayerJoinMessage = z.infer<typeof PlayerJoinMessageSchema>;
