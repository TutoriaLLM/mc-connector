import { z } from "zod";
import { unionFrom } from "../../utils";

import { PlayerTransformMessageSchema, type PlayerTransformMessage } from "./playerTransform";
import { PlayerTravelledMessageSchema, type PlayerTravelledMessage } from "./playerTravelled";

export const generatedInboundMessageSchemas = [
  PlayerTransformMessageSchema,
  PlayerTravelledMessageSchema,
];
export const GeneratedInboundMessageSchema = unionFrom(
  generatedInboundMessageSchemas as z.ZodTypeAny[]
) as z.ZodType<GeneratedInboundMessage>;

export type GeneratedInboundMessage = PlayerTransformMessage | PlayerTravelledMessage;
