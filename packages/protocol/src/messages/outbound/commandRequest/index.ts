import { z } from "zod";

import { OutboundHeaderSchema, PROTOCOL_VERSION } from "@/types/common";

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

export type CommandRequestMessage = z.infer<typeof CommandRequestMessageSchema>;

export type CommandRequestOptions = {
  requestId: string;
  overworld?: string;
};

export function createCommandRequestMessage(
  commandLine: string,
  options: CommandRequestOptions
): CommandRequestMessage {
  return {
    header: {
      requestId: options.requestId,
      messagePurpose: "commandRequest",
      version: PROTOCOL_VERSION,
      messageType: "commandRequest",
    },
    body: {
      version: PROTOCOL_VERSION,
      origin: {
        type: "player",
      },
      overworld: options.overworld ?? "default",
      commandLine,
    },
  };
}
