import type { z } from "zod";

import { PROTOCOL_VERSION } from "../../../types/common";
import type { UnsubscribeRequestMessageSchema } from "./schemas";
import { eventNameSchema } from "../../eventNames";

export {
  UnsubscribeRequestBodySchema,
  UnsubscribeRequestHeaderSchema,
  UnsubscribeRequestMessageSchema,
} from "./schemas";

export type UnsubscribeRequestMessage = z.infer<
  typeof UnsubscribeRequestMessageSchema
>;

export type UnsubscribeRequestOptions = {
  requestId: string;
};

export function createUnsubscribeRequestMessage(
  eventName: z.infer<typeof eventNameSchema>,
  options: UnsubscribeRequestOptions
): UnsubscribeRequestMessage {
  return {
    header: {
      requestId: options.requestId,
      messagePurpose: "unsubscribe",
      version: PROTOCOL_VERSION,
      messageType: "commandRequest",
    },
    body: {
      eventName,
    },
  };
}
