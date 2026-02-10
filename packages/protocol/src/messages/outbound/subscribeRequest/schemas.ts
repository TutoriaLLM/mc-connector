import { z } from "zod";
import { PROTOCOL_VERSION } from "@/types/common";
import { OutboundHeaderSchema } from "@/types/common";
import { eventNameSchema } from "@/messages/eventNames";

export const SubscribeRequestBodySchema = z.object({
  eventName: eventNameSchema,
});

export const SubscribeRequestHeaderSchema = OutboundHeaderSchema.extend({
  messagePurpose: z.literal("subscribe"),
  version: z.literal(PROTOCOL_VERSION),
  messageType: z.literal("commandRequest"),
});

export const SubscribeRequestMessageSchema = z.object({
  header: SubscribeRequestHeaderSchema,
  body: SubscribeRequestBodySchema,
});
