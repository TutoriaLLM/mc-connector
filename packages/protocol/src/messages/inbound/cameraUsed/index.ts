import { z } from "zod";

import { BaseHeaderSchema } from "@/types/common";

export const CameraUsedBodySchema = z.object({
  "isSelfie": z.boolean()
});

export const CameraUsedHeaderSchema = BaseHeaderSchema.extend({
  eventName: z.literal("CameraUsed"),
});

export const CameraUsedMessageSchema = z.object({
  header: CameraUsedHeaderSchema,
  body: CameraUsedBodySchema,
});

export type CameraUsedMessage = z.infer<
  typeof CameraUsedMessageSchema
>;
