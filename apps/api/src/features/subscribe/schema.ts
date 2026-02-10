import { createValidationErrorResponseSchema } from "@/libs/errors/schemas";
import { z } from "@hono/zod-openapi";
import { eventNameSchema } from "protocol";

export const subscribeEventSchema = z.object({
  eventName: eventNameSchema,
});

export const subscribedEventSchema = z.object({
  eventName: eventNameSchema,
});

export const subscribeEventRequest = {
  schema: subscribeEventSchema.openapi("SubscribeEventRequest"),
  vErr: () =>
    createValidationErrorResponseSchema(subscribeEventRequest.schema).openapi(
      "SubscribeEventRequestValidationErrorResponse"
    ),
};

export const subscribeAllEventsRequest = {
  schema: z.object({}).openapi("SubscribeAllEventsRequest"),
  vErr: () =>
    createValidationErrorResponseSchema(
      subscribeAllEventsRequest.schema
    ).openapi("SubscribeAllEventsRequestValidationErrorResponse"),
};
