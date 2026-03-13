import { z } from "zod";

import { BaseHeaderSchema, PlayerSchema } from "../../../types/common";

export const EndOfDayBodySchema = z.object({
  player: PlayerSchema,
});

export const EndOfDayHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("EndOfDay"),
});

export const EndOfDayMessageSchema = z.object({
  header: EndOfDayHeaderSchema,
  body: EndOfDayBodySchema,
});

export type EndOfDayMessage = z.infer<typeof EndOfDayMessageSchema>;
