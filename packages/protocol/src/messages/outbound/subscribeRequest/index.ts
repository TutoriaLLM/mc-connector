import type { z } from "zod";

import { PROTOCOL_VERSION } from "../../../types/common";
import type { SubscribeRequestMessageSchema } from "./schemas";
import type { EventName } from "../../eventNames";

export {
  SubscribeRequestBodySchema,
  SubscribeRequestHeaderSchema,
  SubscribeRequestMessageSchema,
} from "./schemas";

export type SubscribeRequestMessage = z.infer<
  typeof SubscribeRequestMessageSchema
>;

export type SubscribeRequestOptions = {
  requestId: string;
};

export function createSubscribeRequestMessage(
  eventName: EventName,
  options: SubscribeRequestOptions
): SubscribeRequestMessage {
  return {
    header: {
      requestId: options.requestId,
      messagePurpose: "subscribe",
      version: PROTOCOL_VERSION,
      messageType: "commandRequest",
    },
    body: {
      eventName,
    },
  };
}
