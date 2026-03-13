import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const PlayerTeleportedBodySchema = z.object({
  cause: z.number(),
  itemType: z.number(),
  metersTravelled: z.number(),
  player: PlayerSchema,
});

export const PlayerTeleportedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("PlayerTeleported"),
});

export const PlayerTeleportedMessageSchema = z.object({
  header: PlayerTeleportedHeaderSchema,
  body: PlayerTeleportedBodySchema,
});

export type PlayerTeleportedMessage = z.infer<
  typeof PlayerTeleportedMessageSchema
>;
