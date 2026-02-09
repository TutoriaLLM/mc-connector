import { OutboundMessageSchema, type OutboundMessage } from "protocol";
import { parseWithSchema } from "protocol";

export function encodeOutboundMessage(message: OutboundMessage): string {
  const validated = parseWithSchema(
    OutboundMessageSchema,
    message,
    "OutboundMessage"
  );
  return JSON.stringify(validated);
}
