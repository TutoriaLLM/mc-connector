import { z } from "zod";

import { PROTOCOL_VERSION } from "../../../types/common";
import { CommandRequestMessageSchema } from "./schemas";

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
