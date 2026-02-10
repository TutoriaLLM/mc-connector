import { serve } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";
import { Scalar } from "@scalar/hono-api-reference";
import { createServer } from "node:http";
import healthRoutes from "@/features/health";
import subscribeRoutes from "@/features/subscribe";
import unSubscribeRoutes from "@/features/unSubscribe";
import type { Context } from "@/context";
import { AppErrorStatusCode } from "./libs/errors/config";
import { errorResponse } from "./libs/errors";
import { createNodeWebSocket } from "@hono/node-ws";
import {
  getMcWsState,
  registerMinecraftWebSocketGateway,
} from "@/gateways/minecraft/ws";
import { registerEventWebSocketGateway } from "@/gateways/events/ws";
import {
  registerAsyncApiRoute,
} from "@/gateways/asyncapi";

const app = new OpenAPIHono<Context>();

// WebSocket 状態をコンテキストに注入（全ルートで c.get('mcWs') が使える）
app.use("*", async (c, next) => {
  const mcWs = getMcWsState();
  if (mcWs) {
    c.set("mcWs", mcWs);
  }
  await next();
});

//apiドキュメントしかないのでデフォルトでapiドキュメントを表示
app
  .get("/", Scalar({ pageTitle: "mc-connector API Reference", url: "/doc" }))
  .get("/async-api", (c) => {
    const asyncApiViewerHtml = `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>mc-connector AsyncAPI</title>
    <link rel="stylesheet" href="https://unpkg.com/@asyncapi/react-component@latest/styles/default.min.css" />
    <style>
      body {
        margin: 0;
        background: #0f1115;
      }
      #asyncapi {
        min-height: 100vh;
      }
    </style>
  </head>
  <body>
    <div id="asyncapi"></div>
    <script src="https://unpkg.com/@asyncapi/react-component@latest/browser/standalone/index.js"></script>
    <script>
      AsyncApiStandalone.render(
        {
          schema: {
            url: "/asyncapi",
            options: { method: "GET", mode: "cors" },
          },
          config: {
            show: { sidebar: true },
          },
        },
        document.getElementById("asyncapi")
      );
    </script>
  </body>
</html>`;
    return c.html(asyncApiViewerHtml);
  })
  .route("/", healthRoutes)
  .route("/", subscribeRoutes)
  .route("/", unSubscribeRoutes);

app.doc("/doc", {
  openapi: "3.0.0",
  info: {
    version: "1.0.0",
    title: "mc-connector API",
    description:
      "## AsyncAPI Documentation\n\n" +
      "currently Scalar does not support AsyncAPI(WebSocket API) documentation, so the documentation is available at [/async-api](/async-api).",
  },
});
registerAsyncApiRoute(app);

const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

const server = serve({
  fetch: app.fetch,
  overrideGlobalObjects: false,
  port: 3000,
  createServer: createServer,
});

injectWebSocket(server);
registerMinecraftWebSocketGateway(app, upgradeWebSocket);
registerEventWebSocketGateway(app, upgradeWebSocket);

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
