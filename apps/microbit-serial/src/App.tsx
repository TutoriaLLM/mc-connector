import { ConfigPanel } from "./components/ConfigPanel";
import { ConnectionPanel } from "./components/ConnectionPanel";
import { LogsPanel } from "./components/LogsPanel";
import { useSerialBridge } from "./hooks/useSerialBridge";

function App() {
  const bridge = useSerialBridge();

  return (
    <main className="container">
      <h1>micro:bit serial bridge</h1>
      <p>
        APIの<code>/events</code>から<code>PlayerTravelled</code>
        を受信し、移動方向を
        <code>F/B/L/R</code>としてmicro:bitへ送信します。
      </p>

      <ConfigPanel apiBaseUrl={bridge.apiBaseUrl} eventsWsUrl={bridge.eventsWsUrl} />
      <ConnectionPanel
        apiStatus={bridge.apiStatus}
        bleStatus={bridge.bleStatus}
        lastPosition={bridge.lastPosition}
        lastSignal={bridge.lastSignal}
        manualText={bridge.manualText}
        onManualTextChange={bridge.setManualText}
        onConnectApi={bridge.connectApi}
        onDisconnectApi={bridge.disconnectApi}
        onCheckApiHealth={bridge.checkApiHealthWithRpc}
        onConnectBle={bridge.connectBle}
        onDisconnectBle={bridge.disconnectBle}
        onSendManualText={bridge.sendManualText}
      />
      <LogsPanel logs={bridge.logEntries} />
    </main>
  );
}

export default App;
