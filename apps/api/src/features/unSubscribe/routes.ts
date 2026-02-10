import { errorResponses, jsonBody } from "@/libs/openapi";
import { createRoute } from "@hono/zod-openapi";
import {
  unsubscribeAllEventsRequest,
  unsubscribedAllEventsSchema,
  unsubscribedEventSchema,
  unsubscribeEventRequest,
} from "./schema";

/**
 * Route for unsubscribing from events in Minecraft through WebSocket
 */
export const unsubscribeEvent = createRoute({
  method: "post",
  path: "/unSubscribe",
  summary: "unsubscribe from events in Minecraft through WebSocket",
  request: {
    body: {
      content: jsonBody(unsubscribeEventRequest.schema),
    },
  },
  responses: {
    200: {
      content: jsonBody(unsubscribedEventSchema),
      description: "events unsubscribed successfully",
    },
    ...errorResponses({
      validationErrorResponseSchemas: [unsubscribeEventRequest.vErr()],
    }),
  },
});

/**
 * Route for unsubscribing from all events in Minecraft through WebSocket
 */
export const unsubscribeAllEvents = createRoute({
  method: "post",
  path: "/unsubscribe/all",
  summary: "unsubscribe from all events in Minecraft through WebSocket",
  responses: {
    200: {
      content: jsonBody(unsubscribedAllEventsSchema),
      description: "all events unsubscribed successfully",
    },
    ...errorResponses({
      validationErrorResponseSchemas: [unsubscribeAllEventsRequest.vErr()],
    }),
  },
});
