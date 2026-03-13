import { z } from "zod";
import { eventNameSchema, InboundMessageSchema } from "protocol";

export const EventWsSubscribeMessageSchema = z.object({
  type: z.literal("subscribe"),
  events: z.array(eventNameSchema).min(1),
});

export const EventWsUnsubscribeMessageSchema = z.object({
  type: z.literal("unsubscribe"),
  events: z.array(eventNameSchema).min(1),
});

export const EventWsSubscribeAllMessageSchema = z.object({
  type: z.literal("subscribe_all"),
});

export const EventWsUnsubscribeAllMessageSchema = z.object({
  type: z.literal("unsubscribe_all"),
});

export const EventWsClientMessageSchema = z.discriminatedUnion("type", [
  EventWsSubscribeMessageSchema,
  EventWsUnsubscribeMessageSchema,
  EventWsSubscribeAllMessageSchema,
  EventWsUnsubscribeAllMessageSchema,
]);

export const EventWsServerEventMessageSchema = z.object({
  type: z.literal("event"),
  eventName: eventNameSchema,
  payload: InboundMessageSchema,
});

export const EventWsServerAckMessageSchema = z.object({
  type: z.literal("ack"),
  action: z.enum([
    "subscribe",
    "unsubscribe",
    "subscribe_all",
    "unsubscribe_all",
  ]),
  events: z.array(eventNameSchema).optional(),
});

export const EventWsServerErrorMessageSchema = z.object({
  type: z.literal("error"),
  message: z.string(),
});

export type EventWsClientMessage = z.infer<typeof EventWsClientMessageSchema>;
