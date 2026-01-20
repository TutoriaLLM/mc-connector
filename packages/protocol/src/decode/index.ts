import {
	InboundMessageSchema,
	inboundEventNames,
	type InboundMessage,
} from "../messages";
import { UnknownMessageError } from "../../errors";
import { parseJsonText, parseWithSchema } from "../../validate";

export function decodeInboundMessage(rawText: string): InboundMessage {
	const data = parseJsonText(rawText);
	const eventName = extractEventName(data);

	if (eventName && inboundEventNames.indexOf(eventName) === -1) {
		throw new UnknownMessageError(`eventName=${eventName}`);
	}

	return parseWithSchema(InboundMessageSchema, data, "InboundMessage");
}

function extractEventName(data: unknown): string | undefined {
	if (!data || typeof data !== "object") {
		return undefined;
	}

	const header = (data as { header?: unknown }).header;
	if (!header || typeof header !== "object") {
		return undefined;
	}

	const eventName = (header as { eventName?: unknown }).eventName;
	return typeof eventName === "string" ? eventName : undefined;
}
