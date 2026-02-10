import { z } from "zod";
import { PROTOCOL_VERSION } from "@/types/common";
import { OutboundHeaderSchema } from "@/types/common";

export const CommandRequestBodySchema = z.object({
  version: z.literal(PROTOCOL_VERSION),
  origin: z.object({
    type: z.literal("player"),
  }),
  overworld: z.string(),
  commandLine: z.string(),
});

export const CommandRequestHeaderSchema = OutboundHeaderSchema.extend({
  messagePurpose: z.literal("commandRequest"),
  version: z.literal(PROTOCOL_VERSION),
  messageType: z.literal("commandRequest"),
});

export const CommandRequestMessageSchema = z.object({
  header: CommandRequestHeaderSchema,
  body: CommandRequestBodySchema,
});
