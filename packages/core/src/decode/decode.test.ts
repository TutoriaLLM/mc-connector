import { describe, expect, it } from "vitest";

import { decodeInboundMessage } from "./index";
import {
  InvalidJsonError,
  MessageValidationError,
  UnknownMessageError,
} from "protocol";

describe("decodeInboundMessage", () => {
  it("decodes PlayerTravelled messages", () => {
    const payload = {
      header: {
        eventName: "PlayerTravelled",
      },
      body: {
        player: {
          position: {
            x: 1,
            y: 2,
            z: 3,
          },
        },
        isUnderwater: false,
      },
    };

    const result = decodeInboundMessage(JSON.stringify(payload));

    expect(result.header.eventName).toBe("PlayerTravelled");
    expect(result.body.player.position).toEqual({ x: 1, y: 2, z: 3 });
    expect(result.body.isUnderwater).toBe(false);
  });

  it("throws InvalidJsonError for invalid JSON", () => {
    expect(() => decodeInboundMessage("{")).toThrow(InvalidJsonError);
  });

  it("throws UnknownMessageError for unknown events", () => {
    const payload = {
      header: {
        eventName: "SomethingElse",
      },
      body: {},
    };

    expect(() => decodeInboundMessage(JSON.stringify(payload))).toThrow(
      UnknownMessageError
    );
  });

  it("throws MessageValidationError for invalid schema", () => {
    const payload = {
      header: {
        eventName: "PlayerTravelled",
      },
      body: {
        player: {
          position: {
            x: 1,
            y: 2,
          },
        },
      },
    };

    expect(() => decodeInboundMessage(JSON.stringify(payload))).toThrow(
      MessageValidationError
    );
  });
});
