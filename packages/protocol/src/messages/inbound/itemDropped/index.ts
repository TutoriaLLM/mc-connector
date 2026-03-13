import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const ItemDroppedBodySchema = z.object({
  count: z.number(),
  item: z.object({
    aux: z.number(),
    id: z.string(),
    namespace: z.string(),
  }),
  player: PlayerSchema,
});

export const ItemDroppedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("ItemDropped"),
});

export const ItemDroppedMessageSchema = z.object({
  header: ItemDroppedHeaderSchema,
  body: ItemDroppedBodySchema,
});

export type ItemDroppedMessage = z.infer<typeof ItemDroppedMessageSchema>;
