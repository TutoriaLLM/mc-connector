import { z } from "zod";

import {
  BaseHeaderSchema,
  BlockSchema,
  PlayerSchema,
  ToolSchema,
} from "../../../types/common";

export const BlockBrokenBodySchema = z.object({
  block: BlockSchema,
  count: z.number(),
  destructionMethod: z.number(),
  player: PlayerSchema,
  tool: ToolSchema,
  variant: z.number(),
});

export const BlockBrokenHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("BlockBroken"),
});

export const BlockBrokenMessageSchema = z.object({
  header: BlockBrokenHeaderSchema,
  body: BlockBrokenBodySchema,
});

export type BlockBrokenMessage = z.infer<typeof BlockBrokenMessageSchema>;
