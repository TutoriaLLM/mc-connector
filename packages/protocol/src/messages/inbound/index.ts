import type { z } from "zod";

import { unionFrom } from "../utils";
import {
	PlayerTravelledMessageSchema,
	type PlayerTravelledMessage,
} from "./playerTravelled";

export {
	PlayerTravelledBodySchema,
	PlayerTravelledHeaderSchema,
	PlayerTravelledMessageSchema,
} from "./playerTravelled";
export type { PlayerTravelledMessage } from "./playerTravelled";

export const inboundMessageSchemas = [PlayerTravelledMessageSchema];
export const InboundMessageSchema = unionFrom(
	inboundMessageSchemas
) as z.ZodType<InboundMessage>;
export type InboundMessage = PlayerTravelledMessage;
