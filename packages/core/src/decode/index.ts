import {
  InboundMessageSchema,
  eventNameSchema,
  inboundEventNames,
  type InboundMessage,
} from "protocol";
import { UnknownMessageError } from "protocol";
import { parseJsonText, parseWithSchema } from "protocol";
import { z } from "zod";
type EventName = z.infer<typeof eventNameSchema>;

export function decodeInboundMessage(rawText: string): InboundMessage {
  const data = parseJsonText(rawText);
  const eventName = extractEventName(data);

  if (eventName && !inboundEventNames.includes(eventName)) {
    throw new UnknownMessageError(`eventName=${eventName}`);
  }

  return parseWithSchema(InboundMessageSchema, data, "InboundMessage");
}

function extractEventName(data: unknown): EventName | undefined {
  if (!data || typeof data !== "object") {
    return undefined;
  }

  const header = (data as { header?: unknown }).header;
  if (!header || typeof header !== "object") {
    return undefined;
  }

  const eventName = (header as { eventName?: EventName }).eventName;
  return eventName;
}
