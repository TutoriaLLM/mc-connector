import {
	OutboundMessageSchema,
	type OutboundMessage,
} from "../messages";
import { parseWithSchema } from "../../validate";

export function encodeOutboundMessage(message: OutboundMessage): string {
	const validated = parseWithSchema(OutboundMessageSchema, message, "OutboundMessage");
	return JSON.stringify(validated);
}
