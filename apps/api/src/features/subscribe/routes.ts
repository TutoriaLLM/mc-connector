import { errorResponses, jsonBody } from "@/libs/openapi";
import { createRoute } from "@hono/zod-openapi";
import {
  subscribeAllEventsRequest,
  subscribedEventSchema,
  subscribeEventRequest,
} from "./schema";

/**
 * Route for subscribing to events in Minecraft through WebSocket
 */
export const subscribeEvent = createRoute({
  method: "post",
  path: "/subscribe",
  summary: "subscribe to events in Minecraft through WebSocket",
  request: {
    body: {
      content: jsonBody(subscribeEventRequest.schema),
    },
  },
  responses: {
    200: {
      content: jsonBody(subscribedEventSchema),
      description: "events subscribed successfully",
    },
    ...errorResponses({
      validationErrorResponseSchemas: [subscribeEventRequest.vErr()],
    }),
  },
});

/**
 * Route for subscribing to all events in Minecraft through WebSocket
 */
export const subscribeAllEvents = createRoute({
  method: "post",
  path: "/subscribe/all",
  summary: "subscribe to all events in Minecraft through WebSocket",
  responses: {
    ...errorResponses({
      validationErrorResponseSchemas: [subscribeAllEventsRequest.vErr()],
    }),
  },
});
