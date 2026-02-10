import type { createNodeWebSocket } from "@hono/node-ws";
import type { OpenAPIHono } from "@hono/zod-openapi";
import type { Context, McWsClient } from "@/context";
import {
  inboundEventNames,
  type EventName,
  type InboundMessage,
} from "protocol";
import {
  EventWsClientMessageSchema,
  EventWsServerAckMessageSchema,
  EventWsServerErrorMessageSchema,
  EventWsServerEventMessageSchema,
} from "./schema";

const eventClients = new Set<McWsClient>();
const subscriptionsByClient = new Map<McWsClient, Set<EventName>>();

function sendServerError(client: McWsClient, message: string): void {
  client.send(
    JSON.stringify(
      EventWsServerErrorMessageSchema.parse({ type: "error", message })
    )
  );
}

function sendServerAck(
  client: McWsClient,
  action: "subscribe" | "unsubscribe" | "subscribe_all" | "unsubscribe_all",
  events?: EventName[]
): void {
  client.send(
    JSON.stringify(
      EventWsServerAckMessageSchema.parse({
        type: "ack",
        action,
        events,
      })
    )
  );
}

export function registerEventWebSocketGateway(
  app: OpenAPIHono<Context>,
  upgradeWebSocket: ReturnType<typeof createNodeWebSocket>["upgradeWebSocket"]
): void {
  app.get(
    "/events",
    upgradeWebSocket(() => ({
      onOpen: (_message, ws) => {
        const client = ws as McWsClient;
        eventClients.add(client);
        subscriptionsByClient.set(client, new Set<EventName>());
      },
      onMessage(event, ws) {
        const client = ws as McWsClient;
        const raw =
          typeof event.data === "string"
            ? event.data
            : String(event.data ?? "");
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(raw);
        } catch {
          sendServerError(client, "Invalid JSON payload");
          return;
        }

        const parsed = EventWsClientMessageSchema.safeParse(parsedJson);
        if (!parsed.success) {
          sendServerError(client, "Invalid control message");
          return;
        }

        const currentSubscriptions = subscriptionsByClient.get(client);
        if (!currentSubscriptions) {
          sendServerError(client, "Client subscription state not found");
          return;
        }

        switch (parsed.data.type) {
          case "subscribe":
            parsed.data.events.forEach((eventName) => {
              currentSubscriptions.add(eventName);
            });
            sendServerAck(client, "subscribe", parsed.data.events);
            return;
          case "unsubscribe":
            parsed.data.events.forEach((eventName) => {
              currentSubscriptions.delete(eventName);
            });
            sendServerAck(client, "unsubscribe", parsed.data.events);
            return;
          case "subscribe_all":
            subscriptionsByClient.set(
              client,
              new Set<EventName>(inboundEventNames)
            );
            sendServerAck(client, "subscribe_all");
            return;
          case "unsubscribe_all":
            currentSubscriptions.clear();
            sendServerAck(client, "unsubscribe_all");
            return;
        }
      },
      onClose: (_evt, ws) => {
        const client = ws as McWsClient;
        eventClients.delete(client);
        subscriptionsByClient.delete(client);
      },
    }))
  );
}

export function publishEventToClients(message: InboundMessage): void {
  const eventName = message.header.eventName;
  if (!eventName) {
    return;
  }

  const payload = JSON.stringify(
    EventWsServerEventMessageSchema.parse({
      type: "event",
      eventName,
      payload: message,
    })
  );
  eventClients.forEach((client) => {
    const subscriptions = subscriptionsByClient.get(client);
    if (!subscriptions || !subscriptions.has(eventName)) {
      return;
    }
    client.send(payload);
  });
}
