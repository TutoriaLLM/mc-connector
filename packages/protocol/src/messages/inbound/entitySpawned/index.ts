import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const EntitySpawnedBodySchema = z.object({
  mob: z.object({
    type: z.number(),
  }),
  player: PlayerSchema,
  spawnType: z.number(),
});

export const EntitySpawnedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("EntitySpawned"),
});

export const EntitySpawnedMessageSchema = z.object({
  header: EntitySpawnedHeaderSchema,
  body: EntitySpawnedBodySchema,
});

export type EntitySpawnedMessage = z.infer<typeof EntitySpawnedMessageSchema>;
