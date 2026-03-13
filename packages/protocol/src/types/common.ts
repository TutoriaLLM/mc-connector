import { z } from "zod";

export const PROTOCOL_VERSION = 17039360 as const;

export const RequestIdSchema = z.string().uuid();

export const BaseHeaderSchema = z.object({
  requestId: RequestIdSchema.optional(),
  messagePurpose: z.string().optional(),
  version: z.number().int().optional(),
  messageType: z.string().optional(),
  eventName: z.string().optional(),
});

export const OutboundHeaderSchema = z.object({
  requestId: RequestIdSchema,
  messagePurpose: z.string(),
  version: z.number().int(),
  messageType: z.string(),
});

export const Vector3Schema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

export const BlockSchema = z.object({
  aux: z.number(),
  id: z.string(),
  namespace: z.string(),
});

export const ToolSchema = z.object({
  aux: z.number(),
  enchantments: z.array(z.unknown()),
  freeStackSize: z.number(),
  id: z.string(),
  maxStackSize: z.number(),
  namespace: z.string(),
  stackSize: z.number(),
});

export const PlayerSchema = z.object({
  color: z.string(),
  dimension: z.number(),
  id: z.number(),
  name: z.string(),
  position: Vector3Schema,
  type: z.string(),
  variant: z.number(),
  yRot: z.number(),
});

export type BaseHeader = z.infer<typeof BaseHeaderSchema>;
export type OutboundHeader = z.infer<typeof OutboundHeaderSchema>;
export type Vector3 = z.infer<typeof Vector3Schema>;
