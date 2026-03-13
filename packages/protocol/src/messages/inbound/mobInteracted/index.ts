import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const MobInteractedBodySchema = z.object({
  interactionType: z.number(),
  mob: z.object({
    color: z.number(),
    type: z.number(),
    variant: z.number(),
  }),
  player: PlayerSchema,
});

export const MobInteractedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("MobInteracted"),
});

export const MobInteractedMessageSchema = z.object({
  header: MobInteractedHeaderSchema,
  body: MobInteractedBodySchema,
});

export type MobInteractedMessage = z.infer<typeof MobInteractedMessageSchema>;
