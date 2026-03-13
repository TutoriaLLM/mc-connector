import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const PlayerTravelledBodySchema = z.object({
  isUnderwater: z.boolean(),
  metersTravelled: z.number(),
  newBiome: z.number(),
  player: PlayerSchema,
  travelMethod: z.number(),
});

export const PlayerTravelledHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("PlayerTravelled"),
});

export const PlayerTravelledMessageSchema = z.object({
  header: PlayerTravelledHeaderSchema,
  body: PlayerTravelledBodySchema,
});

export type PlayerTravelledMessage = z.infer<
  typeof PlayerTravelledMessageSchema
>;
