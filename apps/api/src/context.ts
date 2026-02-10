import type { Env } from "hono";

/** WebSocket クライアントの送信に必要な最小型（ws パッケージの WebSocket と互換） */
export type McWsClient = {
  send(data: string | Buffer | Uint8Array): void;
};

/** /mc で接続中の WebSocket の状態（コンテキストから参照用） */
export type McWsState = {
  readonly clients: ReadonlySet<McWsClient> | undefined;
  readonly size: number | undefined;
};

export type Context = Env & {
  Variables: {
    mcWs: McWsState;
  };
};
