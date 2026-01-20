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

export type BaseHeader = z.infer<typeof BaseHeaderSchema>;
export type OutboundHeader = z.infer<typeof OutboundHeaderSchema>;
export type Vector3 = z.infer<typeof Vector3Schema>;
