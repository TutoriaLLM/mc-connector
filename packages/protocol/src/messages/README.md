## 新しいメッセージの追加手順

### イベント名

packages/protocol/src/messages/eventNames.ts に名前を追加（inbound イベントの場合）。

### inbound メッセージ

messages/inbound/<メッセージ名>/index.ts でスキーマと型を定義
messages/inbound/index.ts で import し、inboundMessageSchemas と InboundMessage 型に追加

### outbound メッセージ

messages/outbound/<メッセージ名>/index.ts でスキーマと型を定義
messages/outbound/index.ts で import し、outboundMessageSchemas と OutboundMessage 型に追加

> ルートの messages/index.ts は触らなくてよい状態になっています。
