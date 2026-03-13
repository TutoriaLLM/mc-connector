import { z } from "zod";

import { BaseHeaderSchema } from "../../../types/common";

export const PlayerMessageBodySchema = z.object({
  message: z.string(),
  receiver: z.string(),
  sender: z.string(),
  type: z.string(),
});

export const PlayerMessageHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("PlayerMessage"),
});

export const PlayerMessageMessageSchema = z.object({
  header: PlayerMessageHeaderSchema,
  body: PlayerMessageBodySchema,
});

export type PlayerMessageMessage = z.infer<typeof PlayerMessageMessageSchema>;
