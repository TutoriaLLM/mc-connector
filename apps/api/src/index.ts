import { serve } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { type Server as HttpServer, createServer } from "node:http";
import healthRoutes from "@/features/health";
import { AppErrorStatusCode } from "./libs/errors/config";
import { errorResponse } from "./libs/errors";

const app = new OpenAPIHono();

//apiドキュメントしかないのでデフォルトでapiドキュメントを表示
app
  .get("/", Scalar({ pageTitle: "mc-connector API Reference", url: "/doc" }))
  .route("/", healthRoutes);

app.doc("/doc", {
  openapi: "3.0.0",
  info: {
    version: "1.0.0",
    title: "mc-connector API",
  },
});

serve({
  fetch: app.fetch,
  overrideGlobalObjects: false,
  port: 3000,
  createServer: createServer,
});

/* *
 * Common handling of 404 errors
 */
app.notFound((c) => {
  console.info("not found");
  return errorResponse(c, {
    type: "NOT_FOUND",
    message: "Route not found",
  });
});

/* *
 * Common processing for server errors
 */
app.onError((err, c) => {
  // c.get("sentry").captureException(err);
  //exclude error message from better-auth
  if (c.req.url?.includes("/auth")) {
    //return error straight from better-auth
    const statusCode =
      "status" in err
        ? AppErrorStatusCode[err.status as keyof typeof AppErrorStatusCode]
        : 500;
    console.info("error", err);
    const error = err as any;
    return c.json(
      {
        code: error.cause?.code || undefined,
        message: error.cause?.message || err.message || "Internal server error",
        status: statusCode,
        statusText: error.status || "UNAUTHORIZED",
      },
      statusCode
    );
  }
  return errorResponse(c, {
    type: "SERVER_ERROR",
    message: "Internal server error",
    err,
  });
});

export default app;
