import { errorResponse } from "@/libs/errors";
import { unsubscribeAllEvents, unsubscribeEvent } from "./routes";
import { createHonoApp } from "@/libs/create-app";
import { uuidv7 as UUID } from "uuidv7";
import { encodeOutboundMessage } from "core";
import {
  createUnsubscribeRequestMessage,
  eventNameSchema,
  inboundEventNames,
} from "protocol";

/**
 * unsubscribing from events in Minecraft through WebSocket
 */
const app = createHonoApp()
  /**
   * unsubscribe from events in Minecraft through WebSocket
   * requires a valid Minecraft WebSocket connection
   */
  .openapi(unsubscribeEvent, async (c) => {
    const { eventName } = await c.req.valid("json");

    // check if the client is connected to the Minecraft WebSocket
    const mcWs = c.get("mcWs");
    console.log(JSON.stringify(mcWs));
    if (!mcWs) {
      return errorResponse(c, {
        type: "BAD_REQUEST",
        message: "No Minecraft WebSocket connection",
      });
    }

    // send the unsubscribe request to the Minecraft WebSocket
    mcWs.clients?.forEach((client) => {
      client.send(
        encodeOutboundMessage(
          createUnsubscribeRequestMessage(eventName, {
            requestId: UUID(),
          })
        )
      );
    });

    return c.json({ eventName }, 200);
  })

  /**
   * unsubscribe from all events in Minecraft through WebSocket
   * requires a valid Minecraft WebSocket connection
   */
  .openapi(unsubscribeAllEvents, async (c) => {
    const mcWs = c.get("mcWs");
    console.log(JSON.stringify(mcWs));
    if (!mcWs) {
      return errorResponse(c, {
        type: "BAD_REQUEST",
        message: "No Minecraft WebSocket connection",
      });
    }

    const allEvents = inboundEventNames.map((eventName) =>
      eventNameSchema.parse(eventName)
    );
    // send the unsubscribe request to the Minecraft WebSocket
    mcWs.clients?.forEach((client) => {
      allEvents.forEach((eventName) => {
        client.send(
          encodeOutboundMessage(
            createUnsubscribeRequestMessage(eventName, {
              requestId: UUID(),
            })
          )
        );
      });
    });
    return c.json({ message: "ok" as const }, 200);
  });

export default app;
