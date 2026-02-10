import type { createNodeWebSocket } from "@hono/node-ws";
import type { OpenAPIHono } from "@hono/zod-openapi";
import { decodeInboundMessage, encodeOutboundMessage } from "core";
import { createSubscribeRequestMessage } from "protocol";
import { uuidv7 as UUID } from "uuidv7";
import type { Context, McWsClient, McWsState } from "@/context";
import { publishEventToClients } from "@/gateways/events/ws";

/** /mc で接続中の WebSocket クライアント */
const mcClients = new Set<McWsClient>();

export function getMcWsState(): McWsState | undefined {
  if (mcClients.size === 0) {
    return undefined;
  }
  return {
    clients: mcClients,
    size: mcClients.size,
  };
}

export function registerMinecraftWebSocketGateway(
  app: OpenAPIHono<Context>,
  upgradeWebSocket: ReturnType<typeof createNodeWebSocket>["upgradeWebSocket"]
): void {
  /**
   * minecraft websocket upgrade
   */
  app.get(
    "/mc",
    upgradeWebSocket(() => ({
      //TODO: Async APIの対応
      onOpen: (_message, ws) => {
        mcClients.add(ws as McWsClient);
        ws.send(
          encodeOutboundMessage(
            createSubscribeRequestMessage("PlayerTravelled", {
              requestId: UUID(),
            })
          )
        );
      },
      onMessage(event) {
        const raw =
          typeof event.data === "string"
            ? event.data
            : String(event.data ?? "");
        try {
          const decoded = decodeInboundMessage(raw);
          publishEventToClients(decoded);
        } catch (error) {
          console.error(error);
        }
      },
      onClose: (_evt, ws) => {
        mcClients.delete(ws as McWsClient);
      },
    }))
  );
}
