import { createValidationErrorResponseSchema } from "@/libs/errors/schemas";
import { z } from "@hono/zod-openapi";
import { eventNameSchema } from "protocol";

export const unsubscribeEventSchema = z.object({
  eventName: eventNameSchema,
});

export const unsubscribedEventSchema = z.object({
  eventName: eventNameSchema,
});

export const unsubscribedAllEventsSchema = z.object({
  message: z.literal("ok"),
});

export const unsubscribeEventRequest = {
  schema: unsubscribeEventSchema.openapi("UnsubscribeEventRequest"),
  vErr: () =>
    createValidationErrorResponseSchema(unsubscribeEventRequest.schema).openapi(
      "UnsubscribeEventRequestValidationErrorResponse"
    ),
};

export const unsubscribeAllEventsRequest = {
  schema: z.object({}).openapi("UnsubscribeAllEventsRequest"),
  vErr: () =>
    createValidationErrorResponseSchema(
      unsubscribeAllEventsRequest.schema
    ).openapi("UnsubscribeAllEventsRequestValidationErrorResponse"),
};
