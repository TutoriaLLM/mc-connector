import type { ConnectionStatus, DirectionSignal } from "../types";

type ConnectionPanelProps = {
  apiStatus: ConnectionStatus;
  bleStatus: ConnectionStatus;
  lastPosition: string;
  lastSignal: DirectionSignal | null;
  manualText: string;
  onManualTextChange: (value: string) => void;
  onConnectApi: () => void;
  onDisconnectApi: () => void;
  onCheckApiHealth: () => void;
  onConnectBle: () => void;
  onDisconnectBle: () => void;
  onSendManualText: () => void;
};

export const ConnectionPanel = ({
  apiStatus,
  bleStatus,
  lastPosition,
  lastSignal,
  manualText,
  onManualTextChange,
  onConnectApi,
  onDisconnectApi,
  onCheckApiHealth,
  onConnectBle,
  onDisconnectBle,
  onSendManualText,
}: ConnectionPanelProps) => {
  return (
    <section className="panel">
      <h2>Connections</h2>
      <div className="buttons">
        <button type="button" onClick={onConnectApi} disabled={apiStatus === "connecting"}>
          Connect API WS
        </button>
        <button type="button" onClick={onDisconnectApi}>
          Disconnect API WS
        </button>
        <button type="button" onClick={onCheckApiHealth}>
          Check API via Hono RPC
        </button>
      </div>

      <div className="buttons">
        <button type="button" onClick={onConnectBle} disabled={bleStatus === "connecting"}>
          Connect micro:bit BLE
        </button>
        <button type="button" onClick={onDisconnectBle}>
          Disconnect BLE
        </button>
      </div>

      <p>
        API: <strong>{apiStatus}</strong> / BLE: <strong>{bleStatus}</strong>
      </p>
      <p>
        Last position: <code>{lastPosition}</code>
      </p>
      <p>
        Last signal: <code>{lastSignal ?? "-"}</code>
      </p>
      <div className="buttons">
        <input
          value={manualText}
          onChange={(event) => onManualTextChange(event.target.value)}
          placeholder="manual text"
        />
        <button type="button" onClick={onSendManualText}>
          Write Manual UART
        </button>
      </div>
    </section>
  );
};
