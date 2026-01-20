import { z } from "zod";

import {
	PlayerTravelledMessageSchema,
	type PlayerTravelledMessage,
} from "./inbound";
import {
	CommandRequestMessageSchema,
	type CommandRequestMessage,
} from "./outbound";

function unionFrom(schemas: z.ZodTypeAny[]): z.ZodTypeAny {
	if (schemas.length === 1) {
		return schemas[0];
	}
	return z.union(schemas as [z.ZodTypeAny, z.ZodTypeAny, ...z.ZodTypeAny[]]);
}

export const inboundMessageSchemas = [PlayerTravelledMessageSchema];
export const outboundMessageSchemas = [CommandRequestMessageSchema];

export const inboundEventNames = ["PlayerTravelled"];

export const InboundMessageSchema = unionFrom(
	inboundMessageSchemas
) as z.ZodType<InboundMessage>;
export const OutboundMessageSchema = unionFrom(
	outboundMessageSchemas
) as z.ZodType<OutboundMessage>;

export type InboundMessage = PlayerTravelledMessage;
export type OutboundMessage = CommandRequestMessage;

export * from "./inbound";
export * from "./outbound";
