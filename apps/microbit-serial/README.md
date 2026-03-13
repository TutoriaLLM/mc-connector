## microbit-serial（デモ）

mc-connector API を利用して、Micro:Bit を制御するデモです。

`api` の `/events` WebSocket から `PlayerTravelled` を受信し、移動方向を
`F/B/L/R` で micro:bit に BLE UART 送信するデモです。

## 事前条件

- API サーバーが起動していること（デフォルト: `http://localhost:3000`）
- Chromium 系ブラウザを使うこと（WebBluetooth 対応）
- `localhost` または HTTPS でアクセスすること（WebBluetooth は secure context 必須）

## 環境変数

`.env.example` をコピーして `.env` を作成してください。

```bash
cp .env.example .env
```

- `VITE_API_BASE_URL`: API の HTTP URL
- `VITE_EVENTS_WS_URL` (任意): 明示したい場合の WebSocket URL

## 起動

```bash
pnpm install
pnpm --filter microbit-serial dev
```

ブラウザで `http://localhost:5173` を開き、以下を実行します。

1. `Connect API WS`
2. `Connect micro:bit BLE`
3. Minecraft でプレイヤーを移動（前後左右）

イベント受信後、次の信号を micro:bit へ送信します（末尾改行つき）。

- `F`: 前
- `B`: 後
- `L`: 左
- `R`: 右

信号受信後の動作は micro:bit エディター側で実装してください。

## 補足

- `Check API via Hono RPC` ボタンは `hono/client` の `hc` を使った疎通確認です。
- 初回の `PlayerTravelled` は基準点として保持し、2 回目以降の差分から方向を判定します。

---

## 利用例(Micro:Bit)

```javascript
let letter = "";
let stopTime = 0;
bluetooth.startUartService();
Maqueen_V5.I2CInit();

// モーターを止める共通処理
function stopRobot() {
  Maqueen_V5.motorStop(Maqueen_V5.Motors.All);
  stopTime = 0; // タイマーリセット
}

bluetooth.onUartDataReceived(
  serial.delimiters(Delimiters.NewLine),
  function () {
    letter = bluetooth.uartReadUntil(serial.delimiters(Delimiters.NewLine));
    basic.showString(letter);

    // 新しい命令が来たら、前の動作時間を上書き（実質キャンセル）
    stopTime = input.runningTime() + 500;

    if (letter == "F") {
      Maqueen_V5.motorRun(Maqueen_V5.Motors.All, Maqueen_V5.Dir.CW, 100);
    } else if (letter == "B") {
      Maqueen_V5.motorRun(Maqueen_V5.Motors.All, Maqueen_V5.Dir.CCW, 100);
    } else if (letter == "L") {
      Maqueen_V5.motorRun(Maqueen_V5.Motors.M2, Maqueen_V5.Dir.CW, 100); // 左折は右輪を回す
    } else if (letter == "R") {
      Maqueen_V5.motorRun(Maqueen_V5.Motors.M1, Maqueen_V5.Dir.CW, 100); // 右折は左輪を回す
    } else {
      stopRobot();
    }
  }
);

basic.forever(function () {
  // もし動いている最中で、かつ終了時刻を過ぎていたら停止させる
  if (stopTime > 0 && input.runningTime() > stopTime) {
    stopRobot();
    basic.showIcon(IconNames.Asleep);
  }
});
```
