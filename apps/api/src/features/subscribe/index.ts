import { errorResponse } from "@/libs/errors";
import { subscribeEvent } from "./routes";
import { createHonoApp } from "@/libs/create-app";
import { uuidv7 as UUID } from "uuidv7";
import { encodeOutboundMessage } from "core";
import { createSubscribeRequestMessage } from "protocol";

/**
 * subscribing to events in Minecraft through WebSocket
 */
const app = createHonoApp()
  /**
   * subscribe to events in Minecraft through WebSocket
   * requires a valid Minecraft WebSocket connection
   */
  .openapi(subscribeEvent, async (c) => {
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

    // send the subscribe request to the Minecraft WebSocket
    mcWs.clients?.forEach((client) => {
      client.send(
        encodeOutboundMessage(
          createSubscribeRequestMessage(eventName, {
            requestId: UUID(),
          })
        )
      );
    });

    return c.json({ eventName }, 200);
  });

export default app;
