import { z } from "zod";
import { unionFrom } from "../utils";

import {
  BlockBrokenMessageSchema,
  type BlockBrokenMessage,
} from "./blockBroken";
import {
  BlockPlacedMessageSchema,
  type BlockPlacedMessage,
} from "./blockPlaced";
import {
  ChunkChangedMessageSchema,
  type ChunkChangedMessage,
} from "./chunkChanged";
import {
  ChunkLoadedMessageSchema,
  type ChunkLoadedMessage,
} from "./chunkLoaded";
import { EndOfDayMessageSchema, type EndOfDayMessage } from "./endOfDay";
import {
  ItemInteractedMessageSchema,
  type ItemInteractedMessage,
} from "./itemInteracted";
import { ItemUsedMessageSchema, type ItemUsedMessage } from "./itemUsed";
import { PlayerJoinMessageSchema, type PlayerJoinMessage } from "./playerJoin";
import {
  PlayerTeleportedMessageSchema,
  type PlayerTeleportedMessage,
} from "./playerTeleported";
import {
  PlayerTransformMessageSchema,
  type PlayerTransformMessage,
} from "./playerTransform";
import {
  PlayerTravelledMessageSchema,
  type PlayerTravelledMessage,
} from "./playerTravelled";

export * from "./blockBroken";
export * from "./blockPlaced";
export * from "./chunkChanged";
export * from "./chunkLoaded";
export * from "./endOfDay";
export * from "./itemInteracted";
export * from "./itemUsed";
export * from "./playerJoin";
export * from "./playerTeleported";
export * from "./playerTransform";
export * from "./playerTravelled";

export const generatedInboundMessageSchemas = [
  BlockBrokenMessageSchema,
  BlockPlacedMessageSchema,
  ChunkChangedMessageSchema,
  ChunkLoadedMessageSchema,
  EndOfDayMessageSchema,
  ItemInteractedMessageSchema,
  ItemUsedMessageSchema,
  PlayerJoinMessageSchema,
  PlayerTeleportedMessageSchema,
  PlayerTransformMessageSchema,
  PlayerTravelledMessageSchema,
];
export const GeneratedInboundMessageSchema = unionFrom(
  generatedInboundMessageSchemas as z.ZodTypeAny[],
) as z.ZodType<GeneratedInboundMessage>;

export type GeneratedInboundMessage =
  | BlockBrokenMessage
  | BlockPlacedMessage
  | ChunkChangedMessage
  | ChunkLoadedMessage
  | EndOfDayMessage
  | ItemInteractedMessage
  | ItemUsedMessage
  | PlayerJoinMessage
  | PlayerTeleportedMessage
  | PlayerTransformMessage
  | PlayerTravelledMessage;

export const InboundMessageSchema = unionFrom(
  generatedInboundMessageSchemas as z.ZodTypeAny[],
) as z.ZodType<InboundMessage>;
export type InboundMessage = GeneratedInboundMessage;
