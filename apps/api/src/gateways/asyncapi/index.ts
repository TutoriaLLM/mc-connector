import type { OpenAPIHono } from "@hono/zod-openapi";
import { z, type ZodType } from "zod";
import type { Context } from "@/context";
import {
  InboundMessageSchema,
  SubscribeRequestMessageSchema,
  UnsubscribeRequestMessageSchema,
} from "protocol";
import {
  EventWsClientMessageSchema,
  EventWsServerAckMessageSchema,
  EventWsServerErrorMessageSchema,
  EventWsServerEventMessageSchema,
} from "@/gateways/events/ws/schema";

type JsonObject = Record<string, unknown>;

function toJsonSchema(schema: ZodType, name: string): JsonObject {
  return {
    ...z.toJSONSchema(schema, {
      target: "draft-07",
      unrepresentable: "any",
    }),
    title: name,
  } as JsonObject;
}

export function createAsyncApiDocument(): JsonObject {
  const subscribeRequestSchema = toJsonSchema(
    SubscribeRequestMessageSchema,
    "SubscribeRequestMessage"
  );
  const unsubscribeRequestSchema = toJsonSchema(
    UnsubscribeRequestMessageSchema,
    "UnsubscribeRequestMessage"
  );
  const inboundMessageSchema = toJsonSchema(
    InboundMessageSchema,
    "InboundMessage"
  );
  const eventWsClientMessageSchema = toJsonSchema(
    EventWsClientMessageSchema,
    "EventWsClientMessage"
  );
  const eventWsServerEventSchema = toJsonSchema(
    EventWsServerEventMessageSchema,
    "EventWsServerEventMessage"
  );
  const eventWsServerAckSchema = toJsonSchema(
    EventWsServerAckMessageSchema,
    "EventWsServerAckMessage"
  );
  const eventWsServerErrorSchema = toJsonSchema(
    EventWsServerErrorMessageSchema,
    "EventWsServerErrorMessage"
  );

  return {
    asyncapi: "3.0.0",
    info: {
      title: "mc-connector WebSocket API",
      version: "1.0.0",
    },
    servers: {
      local: {
        host: "localhost:3000",
        protocol: "ws",
      },
    },
    channels: {
      mc: {
        address: "/mc",
        messages: {
          subscribeRequest: {
            payload: {
              $ref: "#/components/schemas/SubscribeRequestMessage",
            },
          },
          unsubscribeRequest: {
            payload: {
              $ref: "#/components/schemas/UnsubscribeRequestMessage",
            },
          },
          inboundEvent: {
            payload: {
              $ref: "#/components/schemas/InboundMessage",
            },
          },
        },
      },
      events: {
        address: "/events",
        messages: {
          clientControl: {
            payload: {
              $ref: "#/components/schemas/EventWsClientMessage",
            },
          },
          serverEvent: {
            payload: {
              $ref: "#/components/schemas/EventWsServerEventMessage",
            },
          },
          serverAck: {
            payload: {
              $ref: "#/components/schemas/EventWsServerAckMessage",
            },
          },
          serverError: {
            payload: {
              $ref: "#/components/schemas/EventWsServerErrorMessage",
            },
          },
        },
      },
    },
    operations: {
      mcSendSubscribeRequest: {
        action: "send",
        channel: { $ref: "#/channels/mc" },
        messages: [{ $ref: "#/channels/mc/messages/subscribeRequest" }],
        description: "Send a subscribe request to the Minecraft WebSocket",
      },
      mcSendUnsubscribeRequest: {
        action: "send",
        channel: { $ref: "#/channels/mc" },
        messages: [{ $ref: "#/channels/mc/messages/unsubscribeRequest" }],
        description: "Send a unsubscribe request to the Minecraft WebSocket",
      },
      mcReceiveInboundEvent: {
        action: "receive",
        channel: { $ref: "#/channels/mc" },
        messages: [{ $ref: "#/channels/mc/messages/inboundEvent" }],
        description: "Receive an inbound event from the Minecraft WebSocket",
      },
      eventsReceiveControlMessage: {
        action: "receive",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/clientControl" }],
        description: "Receive a control message from the client",
      },
      eventsSendEvent: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/serverEvent" }],
        description: "Send an event to the client",
      },
      eventsSendAck: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/serverAck" }],
        description: "Send an ack message to the client",
      },
      eventsSendError: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/serverError" }],
        description: "Send an error message to the client",
      },
    },
    components: {
      schemas: {
        SubscribeRequestMessage: subscribeRequestSchema,
        UnsubscribeRequestMessage: unsubscribeRequestSchema,
        InboundMessage: inboundMessageSchema,
        EventWsClientMessage: eventWsClientMessageSchema,
        EventWsServerEventMessage: eventWsServerEventSchema,
        EventWsServerAckMessage: eventWsServerAckSchema,
        EventWsServerErrorMessage: eventWsServerErrorSchema,
      },
    },
  };
}

export function registerAsyncApiRoute(app: OpenAPIHono<Context>): void {
  app.get("/asyncapi", (c) => {
    return c.json(createAsyncApiDocument(), 200);
  });

  app.get("/asyncapi.json", (c) => {
    return c.json(createAsyncApiDocument(), 200);
  });
}
