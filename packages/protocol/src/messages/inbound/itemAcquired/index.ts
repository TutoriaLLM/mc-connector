import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const ItemAcquiredBodySchema = z.object({
  acquisitionMethodId: z.number(),
  count: z.number(),
  item: z.object({
    aux: z.number(),
    id: z.string(),
    namespace: z.string(),
  }),
  player: PlayerSchema,
});

export const ItemAcquiredHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("ItemAcquired"),
});

export const ItemAcquiredMessageSchema = z.object({
  header: ItemAcquiredHeaderSchema,
  body: ItemAcquiredBodySchema,
});

export type ItemAcquiredMessage = z.infer<typeof ItemAcquiredMessageSchema>;
