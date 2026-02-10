import type { z } from "zod";

import { unionFrom } from "../utils";
import type { CommandRequestMessage } from "./commandRequest";
import { CommandRequestMessageSchema } from "./commandRequest/schemas";
import type { SubscribeRequestMessage } from "./subscribeRequest";
import { SubscribeRequestMessageSchema } from "./subscribeRequest/schemas";
import type { UnsubscribeRequestMessage } from "./unSubscribeRequest";
import { UnsubscribeRequestMessageSchema } from "./unSubscribeRequest/schemas";

export {
  CommandRequestBodySchema,
  CommandRequestHeaderSchema,
  CommandRequestMessageSchema,
} from "./commandRequest/schemas";
export type {
  CommandRequestMessage,
  CommandRequestOptions,
} from "./commandRequest";
export { createCommandRequestMessage } from "./commandRequest";
export {
  SubscribeRequestBodySchema,
  SubscribeRequestHeaderSchema,
  SubscribeRequestMessageSchema,
} from "./subscribeRequest/schemas";
export type {
  SubscribeRequestMessage,
  SubscribeRequestOptions,
} from "./subscribeRequest";
export { createSubscribeRequestMessage } from "./subscribeRequest";
export {
  UnsubscribeRequestBodySchema,
  UnsubscribeRequestHeaderSchema,
  UnsubscribeRequestMessageSchema,
} from "./unSubscribeRequest/schemas";
export type {
  UnsubscribeRequestMessage,
  UnsubscribeRequestOptions,
} from "./unSubscribeRequest";
export { createUnsubscribeRequestMessage } from "./unSubscribeRequest";

export const outboundMessageSchemas = [
  CommandRequestMessageSchema,
  SubscribeRequestMessageSchema,
  UnsubscribeRequestMessageSchema,
];
export const OutboundMessageSchema = unionFrom(
  outboundMessageSchemas
) as z.ZodType<OutboundMessage>;
export type OutboundMessage =
  | CommandRequestMessage
  | SubscribeRequestMessage
  | UnsubscribeRequestMessage;
