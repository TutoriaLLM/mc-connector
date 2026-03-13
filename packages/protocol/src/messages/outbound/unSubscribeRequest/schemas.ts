import { z } from "zod";
import { OutboundHeaderSchema, PROTOCOL_VERSION } from "../../../types/common";

export const UnsubscribeRequestBodySchema = z.object({
  eventName: z.string(),
});

export const UnsubscribeRequestHeaderSchema = OutboundHeaderSchema.extend({
  messagePurpose: z.literal("unsubscribe"),
  version: z.literal(PROTOCOL_VERSION),
  messageType: z.literal("commandRequest"),
});

export const UnsubscribeRequestMessageSchema = z.object({
  header: UnsubscribeRequestHeaderSchema,
  body: UnsubscribeRequestBodySchema,
});
