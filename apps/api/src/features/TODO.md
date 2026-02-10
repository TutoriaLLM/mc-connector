追加が必要なルート

- [x] unSubscribe
  - リスナーを解除
- [ ] subscribe
  - リスナーを追加
- [ ] events(websocket)
  - subscribe したイベントが流れてくる。
- [ ] status
  - [ ] /{state の種類}
    - subscribe したイベントを元に作成される state の種類に対応する status を返す。

---

以下、AI のおすすめです:

その整理はかなり良いです。`status` は HTTP snapshot に寄せて、`events` を WS で作り込むのが自然です。型定義をどう切るかを、今の `protocol/core` 構成に合わせて具体化するため関連ファイルを少し確認します。

[4 tools called]

その方向で正しいです。  
**`events` をしっかり作って、クライアントごとに「特定イベントだけ配信」**は十分できます。

今のコード的にも、Minecraft 受信は `decodeInboundMessage()` を通っているので、ここを起点に配信制御できます。

```12:21:packages/core/src/decode/index.ts
export function decodeInboundMessage(rawText: string): InboundMessage {
  const data = parseJsonText(rawText);
  const eventName = extractEventName(data);

  if (eventName && !inboundEventNames.includes(eventName)) {
    throw new UnknownMessageError(`eventName=${eventName}`);
  }

  return parseWithSchema(InboundMessageSchema, data, "InboundMessage");
}
```

ただし現状は `InboundMessage` が `PlayerTravelled` しか型化されていないので、ここが設計の要点です。

```16:20:packages/protocol/src/messages/inbound/index.ts
export const inboundMessageSchemas = [PlayerTravelledMessageSchema];
export const InboundMessageSchema = unionFrom(
  inboundMessageSchemas
) as z.ZodType<InboundMessage>;
export type InboundMessage = PlayerTravelledMessage;
```

## おすすめ設計（型崩れしにくい）

- `events` は WS で提供
- クライアント接続後に `subscribe` メッセージで購読イベントを指定
- サーバー側で `Map<client, Set<eventName>>` を持ってフィルタ配信
- `status` は HTTP snapshot 専用（今の判断で OK）

## 型定義の作り方（重要）

`eventName -> payload` のマップを 1 箇所で定義すると楽です。

```ts
type EventPayloadMap = {
  PlayerTravelled: PlayerTravelledMessage["body"];
  // 追加イベントをここに増やす
};

type SupportedEventName = keyof EventPayloadMap;

type WsServerEvent<E extends SupportedEventName = SupportedEventName> = {
  type: "event";
  eventName: E;
  data: EventPayloadMap[E];
  ts: string;
};

type WsClientControl =
  | { type: "subscribe"; events: SupportedEventName[] }
  | { type: "unsubscribe"; events: SupportedEventName[] };
```

この形だと、

- 配信イベントごとに `data` 型が自動で絞られる
- イベント追加時は `EventPayloadMap` を増やすだけ
- `zod` でも `discriminatedUnion` にしやすい

## 実務でハマりやすい点

- `eventNames.ts` は大量列挙でも、**payload schema が無いイベントは型安全に扱えない**
- なので最初は「WS で外に出す対象 = 型化済みイベントのみ」に制限するのが安全
- 将来イベントを増やすたびに  
  `protocol/inbound/<event>/index.ts` → `inbound/index.ts` union 追加 の流れで拡張

あなたの `TODO` なら、まずは  
`events(WS): PlayerTravelledのみ型安全配信` + `status(HTTP): position snapshot`  
で始めるのが最小で堅いです。
