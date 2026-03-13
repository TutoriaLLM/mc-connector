import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const ItemInteractedBodySchema = z.object({
  count: z.number(),
  item: z.object({
    aux: z.number(),
    enchantments: z.array(z.unknown()),
    freeStackSize: z.number(),
    id: z.string(),
    maxStackSize: z.number(),
    namespace: z.string(),
    stackSize: z.number(),
  }),
  method: z.number(),
  player: PlayerSchema,
});

export const ItemInteractedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("ItemInteracted"),
});

export const ItemInteractedMessageSchema = z.object({
  header: ItemInteractedHeaderSchema,
  body: ItemInteractedBodySchema,
});

export type ItemInteractedMessage = z.infer<typeof ItemInteractedMessageSchema>;
