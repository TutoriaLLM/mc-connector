import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const ItemUsedBodySchema = z.object({
  count: z.number(),
  item: z.object({
    aux: z.number(),
    id: z.string(),
    namespace: z.string(),
  }),
  player: PlayerSchema,
  useMethod: z.number(),
});

export const ItemUsedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("ItemUsed"),
});

export const ItemUsedMessageSchema = z.object({
  header: ItemUsedHeaderSchema,
  body: ItemUsedBodySchema,
});

export type ItemUsedMessage = z.infer<typeof ItemUsedMessageSchema>;
