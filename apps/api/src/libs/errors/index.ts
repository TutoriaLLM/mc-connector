import { AppErrorStatusCode, type AppErrorType } from "@/libs/errors/config";
import type { errorResponseSchema } from "@/libs/errors/schemas";
import type { z } from "@hono/zod-openapi";
import type { Context } from "hono";

/* *
 * Functions that return error responses
 *
 * status code is derived in the function from AppErrorType
 */
export const errorResponse = <ErrorType extends AppErrorType>(
	c: Context,
	{
		message,
		type,
		err,
	}: {
		message: string;
		type: ErrorType;
		err?: Error;
	},
) => {
	if (err != null) console.error(err);

	const statusCode = AppErrorStatusCode[type];

	const error = {
		message,
		type,
		status: statusCode,
	};

	return c.json(
		{ error } as const satisfies z.infer<typeof errorResponseSchema>,
		statusCode,
	);
};
