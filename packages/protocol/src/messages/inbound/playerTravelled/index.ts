import { z } from "zod";

import { BaseHeaderSchema, Vector3Schema } from "@/types/common";

export const PlayerTravelledBodySchema = z.object({
  player: z.object({
    position: Vector3Schema,
  }),
  isUnderwater: z.boolean(),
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
