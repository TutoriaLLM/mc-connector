import { describe, expect, it } from "vitest";

import { createCommandRequestMessage } from "protocol";
import { encodeOutboundMessage } from "./index";
import { MessageValidationError } from "protocol";
import { PROTOCOL_VERSION } from "protocol";

describe("encodeOutboundMessage", () => {
  it("encodes commandRequest messages", () => {
    const message = createCommandRequestMessage("/say hello", {
      requestId: "550e8400-e29b-41d4-a716-446655440000",
    });

    const json = encodeOutboundMessage(message);
    const parsed = JSON.parse(json);

    expect(parsed.header).toEqual({
      requestId: "550e8400-e29b-41d4-a716-446655440000",
      messagePurpose: "commandRequest",
      version: PROTOCOL_VERSION,
      messageType: "commandRequest",
    });
    expect(parsed.body.commandLine).toBe("/say hello");
  });

  it("throws MessageValidationError for invalid payloads", () => {
    const message = createCommandRequestMessage("/say hello", {
      requestId: "not-a-uuid",
    });

    expect(() => encodeOutboundMessage(message)).toThrow(
      MessageValidationError
    );
  });
});
