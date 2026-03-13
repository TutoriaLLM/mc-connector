import { z } from "zod";

import {
  BaseHeaderSchema,
  BlockSchema,
  ToolSchema,
  PlayerSchema,
} from "../../../types/common";

export const BlockPlacedBodySchema = z.object({
  block: BlockSchema,
  count: z.number(),
  placedUnderWater: z.boolean(),
  placementMethod: z.number(),
  player: PlayerSchema,
  tool: ToolSchema,
});

export const BlockPlacedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("BlockPlaced"),
});

export const BlockPlacedMessageSchema = z.object({
  header: BlockPlacedHeaderSchema,
  body: BlockPlacedBodySchema,
});

export type BlockPlacedMessage = z.infer<typeof BlockPlacedMessageSchema>;
