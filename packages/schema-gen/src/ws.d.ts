declare module "ws" {
	import type { IncomingMessage } from "node:http";
	import type { Duplex } from "node:stream";

	export class WebSocket {
		on(event: "close", listener: (code: number, reason: Buffer) => void): this;
		on(event: "error", listener: (error: Error) => void): this;
		on(event: "message", listener: (data: string | Buffer) => void): this;
		on(event: "open", listener: () => void): this;

		send(data: string): void;
	}

	export class WebSocketServer {
		constructor(options: { noServer: true });

		emit(event: "connection", socket: WebSocket, request: IncomingMessage): boolean;
		handleUpgrade(
			request: IncomingMessage,
			socket: Duplex,
			head: Buffer,
			callback: (socket: WebSocket) => void
		): void;

		on(
			event: "connection",
			listener: (socket: WebSocket, request: IncomingMessage) => void
		): this;
		on(event: "error", listener: (error: Error) => void): this;
	}
}
