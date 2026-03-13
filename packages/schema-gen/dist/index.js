import { createServer } from "node:http";
import { encodeOutboundMessage } from "core";
import { createInboundSchemaCollector, createSubscribeAllRequests, } from "protocol";
import { WebSocketServer } from "ws";
async function main() {
    const options = parseCliOptions(process.argv.slice(2));
    const collector = createInboundSchemaCollector({
        logger: console,
        outDir: options.outDir,
    });
    const serverUrl = createServerUrl(options);
    const httpServer = createServer((request, response) => {
        if (request.url === options.path) {
            response.writeHead(426, { "Content-Type": "text/plain" });
            response.end("Upgrade Required");
            return;
        }
        response.writeHead(404, { "Content-Type": "text/plain" });
        response.end("Not Found");
    });
    const wsServer = new WebSocketServer({ noServer: true });
    httpServer.on("upgrade", (request, socket, head) => {
        if (request.url !== options.path) {
            socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
            socket.destroy();
            return;
        }
        wsServer.handleUpgrade(request, socket, head, (client) => {
            wsServer.emit("connection", client, request);
        });
    });
    httpServer.listen(options.port, options.host, () => {
        console.log(`[schema-gen] listening: ${serverUrl}`);
    });
    wsServer.on("connection", (socket) => {
        console.log("[schema-gen] minecraft connected");
        const requests = createSubscribeAllRequests({
            createRequestId: () => crypto.randomUUID(),
        });
        for (const request of requests) {
            socket.send(encodeOutboundMessage(request));
        }
        socket.on("message", (data) => {
            const raw = typeof data === "string" ? data : data.toString("utf8");
            const result = collector.observe(raw);
            if (result.eventName) {
                console.log(`[schema-gen] ${result.eventName}`);
            }
        });
        socket.on("error", (error) => {
            console.error("[schema-gen] client error:", error);
            process.exitCode = 1;
        });
        socket.on("close", (code, reason) => {
            const detail = reason.length > 0 ? ` ${reason.toString("utf8")}` : "";
            console.log(`[schema-gen] minecraft disconnected: ${code}${detail}`);
        });
    });
    httpServer.on("error", (error) => {
        console.error("[schema-gen] server error:", error);
        process.exitCode = 1;
    });
    wsServer.on("error", (error) => {
        console.error("[schema-gen] ws error:", error);
        process.exitCode = 1;
    });
}
function parseCliOptions(argv) {
    let host = process.env.SCHEMA_GEN_HOST ?? "127.0.0.1";
    let outDir;
    let path = process.env.SCHEMA_GEN_PATH ?? "/mc";
    let portValue = process.env.SCHEMA_GEN_PORT ?? "19135";
    for (let index = 0; index < argv.length; index += 1) {
        const value = argv[index];
        if (value === "--host") {
            host = argv[index + 1] ?? host;
            index += 1;
            continue;
        }
        if (value === "--out-dir") {
            outDir = argv[index + 1];
            index += 1;
            continue;
        }
        if (value === "--path") {
            path = argv[index + 1] ?? path;
            index += 1;
            continue;
        }
        if (value === "--port") {
            portValue = argv[index + 1] ?? portValue;
            index += 1;
        }
    }
    const port = Number(portValue);
    if (!Number.isInteger(port) || port <= 0) {
        throw new Error("A valid port is required. Pass --port or set SCHEMA_GEN_PORT.");
    }
    return {
        host,
        outDir,
        path: normalizePath(path),
        port,
    };
}
function createServerUrl(options) {
    return `ws://${options.host}:${options.port}${options.path}`;
}
function normalizePath(path) {
    if (path.length === 0 || path === "/") {
        return "/";
    }
    return path.startsWith("/") ? path : `/${path}`;
}
main().catch((error) => {
    console.error("[schema-gen] fatal:", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map