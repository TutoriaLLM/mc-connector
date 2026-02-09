import { jsonBody } from "@/libs/openapi";
import { createRoute } from "@hono/zod-openapi";
import { statusCheckSchema } from "./schema.js";

/**
 * Route for checking the server's running status.
 * Returns a 200 status code along with a small JSON object to indicate the server is up.
 */
export const getStatus = createRoute({
  method: "get",
  path: "/status",
  summary: "Return 200 when server is running",
  responses: {
    200: {
      content: jsonBody(statusCheckSchema),
      description: "Server is running",
    },
  },
});
