import { z } from "zod";

import { InvalidJsonError, MessageValidationError } from "./errors";

export function parseJsonText(rawText: string): unknown {
	try {
		return JSON.parse(rawText);
	} catch (error) {
		throw new InvalidJsonError(rawText, error);
	}
}

export function parseWithSchema<T>(
	schema: z.ZodType<T>,
	value: unknown,
	context?: string
): T {
	const result = schema.safeParse(value);
	if (result.success) {
		return result.data;
	}

	const issues = result.error.issues.map((issue) => {
		const path = issue.path.length ? issue.path.join(".") : "(root)";
		return `${context ?? "Message"}: ${path} ${issue.message}`;
	});

	throw new MessageValidationError(issues);
}
