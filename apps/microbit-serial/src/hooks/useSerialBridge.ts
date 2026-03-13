import { hc } from "hono/client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  eventNameSchema,
  InboundMessageSchema,
  PlayerTravelledMessageSchema,
  type PlayerTravelledMessage,
} from "protocol";
import { z } from "zod";
import type {
  ConnectionStatus,
  DirectionSignal,
  LogEntry,
  LogLevel,
} from "../types";

const NUS_SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
const NUS_RX_CHARACTERISTIC_UUID = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
const SIGNAL_THRESHOLD = 0.01;
const SIGNAL_DELIMITER = "\n";
const UUID1 = "UUID1";

const UART_UUID_PROFILE = {
  id: UUID1,
  serviceUuid: NUS_SERVICE_UUID,
  characteristicUuid: NUS_RX_CHARACTERISTIC_UUID,
} as const;

type RpcStatusClient = {
  status: {
    $get: () => Promise<Response>;
  };
};

const EventWsSubscribeMessageSchema = z.object({
  type: z.literal("subscribe"),
  events: z.array(eventNameSchema).min(1),
});

const EventWsServerEventMessageSchema = z.object({
  type: z.literal("event"),
  eventName: eventNameSchema,
  payload: InboundMessageSchema,
});

const EventWsServerAckMessageSchema = z.object({
  type: z.literal("ack"),
  action: z.enum([
    "subscribe",
    "unsubscribe",
    "subscribe_all",
    "unsubscribe_all",
  ]),
  events: z.array(eventNameSchema).optional(),
});

const EventWsServerErrorMessageSchema = z.object({
  type: z.literal("error"),
  message: z.string(),
});

const EventWsServerMessageSchema = z.discriminatedUnion("type", [
  EventWsServerEventMessageSchema,
  EventWsServerAckMessageSchema,
  EventWsServerErrorMessageSchema,
]);

const toHttpBaseUrl = (raw: string): string => {
  const trimmed = raw.trim();
  return trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
};

const toEventsWsUrl = (httpBaseUrl: string): string =>
  `${httpBaseUrl.replace(/^http/i, "ws")}/events`;

const ensureTrailingDelimiter = (value: string): string =>
  value.endsWith(SIGNAL_DELIMITER) ? value : `${value}${SIGNAL_DELIMITER}`;

const normalizeUuid = (value: string): string => value.trim().toLowerCase();
const isWritableCharacteristic = (
  characteristic: BluetoothRemoteGATTCharacteristic
): boolean =>
  Boolean(
    characteristic.properties.write || characteristic.properties.writeWithoutResponse
  );

const describeCharacteristic = (
  characteristic: BluetoothRemoteGATTCharacteristic
): string =>
  `${characteristic.uuid} (write=${String(
    characteristic.properties.write
  )}, writeWithoutResponse=${String(characteristic.properties.writeWithoutResponse)})`;

const resolveUartService = async (
  server: BluetoothRemoteGATTServer
): Promise<BluetoothRemoteGATTService> => {
  const discoveredServices = await server.getPrimaryServices();
  const matchedService = discoveredServices.find(
    (service) =>
      normalizeUuid(service.uuid) ===
      normalizeUuid(UART_UUID_PROFILE.serviceUuid)
  );

  if (matchedService) {
    return matchedService;
  }

  return server.getPrimaryService(UART_UUID_PROFILE.serviceUuid);
};

const resolveUartRxCharacteristic = async (
  service: BluetoothRemoteGATTService
): Promise<BluetoothRemoteGATTCharacteristic> => {
  const discoveredCharacteristics = await service.getCharacteristics();
  const matchedCharacteristicByUuid = discoveredCharacteristics.find(
    (characteristic) =>
      normalizeUuid(characteristic.uuid) ===
      normalizeUuid(UART_UUID_PROFILE.characteristicUuid)
  );

  if (matchedCharacteristicByUuid && isWritableCharacteristic(matchedCharacteristicByUuid)) {
    return matchedCharacteristicByUuid;
  }

  const firstWritableCharacteristic = discoveredCharacteristics.find(
    isWritableCharacteristic
  );
  if (firstWritableCharacteristic) {
    return firstWritableCharacteristic;
  }

  if (matchedCharacteristicByUuid) {
    return matchedCharacteristicByUuid;
  }

  const characteristicByUuid = await service.getCharacteristic(
    UART_UUID_PROFILE.characteristicUuid
  );
  if (isWritableCharacteristic(characteristicByUuid)) {
    return characteristicByUuid;
  }

  throw new Error(
    "No writable characteristic found in UART service. Check micro:bit firmware/service configuration."
  );
};

const getDirectionSignal = (
  previous: PlayerTravelledMessage["body"]["player"]["position"],
  current: PlayerTravelledMessage["body"]["player"]["position"]
): DirectionSignal | null => {
  const dx = current.x - previous.x;
  const dz = current.z - previous.z;

  if (Math.abs(dx) < SIGNAL_THRESHOLD && Math.abs(dz) < SIGNAL_THRESHOLD) {
    return null;
  }

  if (Math.abs(dz) >= Math.abs(dx)) {
    return dz < 0 ? "F" : "B";
  }

  return dx > 0 ? "R" : "L";
};

export const useSerialBridge = () => {
  const [apiStatus, setApiStatus] = useState<ConnectionStatus>("disconnected");
  const [bleStatus, setBleStatus] = useState<ConnectionStatus>("disconnected");
  const [lastSignal, setLastSignal] = useState<DirectionSignal | null>(null);
  const [lastPosition, setLastPosition] = useState<string>("-");
  const [manualText, setManualText] = useState<string>("up");
  const [logEntries, setLogEntries] = useState<LogEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const bleDeviceRef = useRef<BluetoothDevice | null>(null);
  const bleRxRef = useRef<BluetoothRemoteGATTCharacteristic | null>(null);
  const bleDisconnectHandlerRef = useRef<((event: Event) => void) | null>(null);
  const previousPositionRef = useRef<
    PlayerTravelledMessage["body"]["player"]["position"] | null
  >(null);

  const apiBaseUrl = useMemo(
    () =>
      toHttpBaseUrl(
        import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000"
      ),
    []
  );
  const eventsWsUrl = useMemo(() => {
    const configured = import.meta.env.VITE_EVENTS_WS_URL;
    return configured && configured.trim().length > 0
      ? configured
      : toEventsWsUrl(apiBaseUrl);
  }, [apiBaseUrl]);

  const rpcClient = useMemo(() => hc(apiBaseUrl), [apiBaseUrl]);

  const appendLog = useCallback((level: LogLevel, message: string) => {
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
    setLogEntries((current) =>
      [{ id, level, message }, ...current].slice(0, 100)
    );
  }, []);

  const disconnectBle = useCallback(() => {
    const device = bleDeviceRef.current;
    const handler = bleDisconnectHandlerRef.current;

    if (device && handler) {
      device.removeEventListener("gattserverdisconnected", handler);
    }

    if (device?.gatt?.connected) {
      device.gatt.disconnect();
    }

    bleDisconnectHandlerRef.current = null;
    bleRxRef.current = null;
    bleDeviceRef.current = null;
    setBleStatus("disconnected");
    appendLog("info", "BLE disconnected.");
  }, [appendLog]);

  const writeUartText = useCallback(
    async (rawText: string) => {
      const rx = bleRxRef.current;
      const device = bleDeviceRef.current;
      if (!rx) {
        appendLog("warn", `BLE is not connected. Skipped payload: ${rawText}`);
        return false;
      }
      if (!device?.gatt?.connected) {
        appendLog(
          "warn",
          `BLE GATT is not connected. Skipped payload: ${rawText}`
        );
        return false;
      }

      if (!isWritableCharacteristic(rx)) {
        appendLog(
          "error",
          `Characteristic is not writable: ${describeCharacteristic(rx)}`
        );
        setBleStatus("error");
        return false;
      }

      const payload = ensureTrailingDelimiter(rawText);
      const encoded = new TextEncoder().encode(payload);

      try {
        if (rx.properties.write && "writeValueWithResponse" in rx) {
          await rx.writeValueWithResponse(encoded);
          appendLog(
            "info",
            `UART write success(with response): ${JSON.stringify(payload)}`
          );
          return true;
        }

        if (rx.properties.writeWithoutResponse) {
          await rx.writeValueWithoutResponse(encoded);
          appendLog(
            "info",
            `UART write success(without response): ${JSON.stringify(payload)}`
          );
          return true;
        }

        if ("writeValue" in rx) {
          await rx.writeValue(encoded);
          appendLog(
            "info",
            `UART write success(legacy): ${JSON.stringify(payload)}`
          );
          return true;
        }

        throw new Error("No compatible write method on UART characteristic.");
      } catch (error) {
        setBleStatus("error");
        appendLog("error", `UART write failed: ${String(error)}`);
        return false;
      }
    },
    [appendLog]
  );

  const sendSignalToMicrobit = useCallback(
    async (signal: DirectionSignal) => {
      const succeeded = await writeUartText(signal);
      if (!succeeded) {
        return;
      }
      setLastSignal(signal);
    },
    [writeUartText]
  );

  const onPlayerTravelled = useCallback(
    async (message: PlayerTravelledMessage) => {
      const currentPosition = message.body.player.position;
      setLastPosition(
        `x:${currentPosition.x.toFixed(2)} y:${currentPosition.y.toFixed(
          2
        )} z:${currentPosition.z.toFixed(2)}`
      );

      const previousPosition = previousPositionRef.current;
      previousPositionRef.current = currentPosition;

      if (!previousPosition) {
        appendLog("info", "PlayerTravelled baseline captured.");
        return;
      }

      const signal = getDirectionSignal(previousPosition, currentPosition);
      if (!signal) {
        return;
      }

      appendLog("info", `Direction detected: ${signal}`);
      await sendSignalToMicrobit(signal);
    },
    [appendLog, sendSignalToMicrobit]
  );

  const disconnectApi = useCallback(() => {
    const ws = wsRef.current;
    if (!ws) {
      setApiStatus("disconnected");
      return;
    }

    ws.close(1000, "manual disconnect");
    wsRef.current = null;
    setApiStatus("disconnected");
    appendLog("info", "Events WebSocket disconnected.");
  }, [appendLog]);

  const connectApi = useCallback(() => {
    const currentWs = wsRef.current;
    if (
      currentWs &&
      (currentWs.readyState === WebSocket.OPEN ||
        currentWs.readyState === WebSocket.CONNECTING)
    ) {
      appendLog("info", "Events WebSocket is already open or connecting.");
      return;
    }

    setApiStatus("connecting");
    appendLog("info", `Connecting to ${eventsWsUrl}`);
    const ws = new WebSocket(eventsWsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setApiStatus("connected");
      appendLog("info", "Events WebSocket connected.");

      const subscribeMessage = EventWsSubscribeMessageSchema.parse({
        type: "subscribe",
        events: ["PlayerTravelled"],
      });
      ws.send(JSON.stringify(subscribeMessage));
      appendLog("info", "Sent subscribe request: PlayerTravelled");
    };

    ws.onmessage = async (event) => {
      let raw: unknown;
      try {
        raw = JSON.parse(event.data as string);
      } catch {
        appendLog("warn", "Received non-JSON message from API.");
        return;
      }

      const parsed = EventWsServerMessageSchema.safeParse(raw);
      if (!parsed.success) {
        appendLog("warn", "Received message that did not match ws schema.");
        return;
      }

      const message = parsed.data;
      if (message.type === "ack") {
        appendLog("info", `ACK: ${message.action}`);
        return;
      }
      if (message.type === "error") {
        appendLog("error", `API error: ${message.message}`);
        return;
      }
      if (message.eventName !== "PlayerTravelled") {
        return;
      }

      const payload = PlayerTravelledMessageSchema.safeParse(message.payload);
      if (!payload.success) {
        appendLog("warn", "PlayerTravelled payload validation failed.");
        return;
      }

      await onPlayerTravelled(payload.data);
    };

    ws.onerror = () => {
      setApiStatus("error");
      appendLog("error", "Events WebSocket error.");
    };

    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      setApiStatus("disconnected");
      appendLog("info", "Events WebSocket closed.");
    };
  }, [appendLog, eventsWsUrl, onPlayerTravelled]);

  const connectBle = useCallback(async () => {
    if (!navigator.bluetooth) {
      setBleStatus("error");
      appendLog("error", "WebBluetooth is not available in this browser.");
      return;
    }

    setBleStatus("connecting");

    try {
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: "BBC micro:bit" }, { namePrefix: "micro:bit" }],
        optionalServices: [UART_UUID_PROFILE.serviceUuid],
      });

      const previousDevice = bleDeviceRef.current;
      const previousHandler = bleDisconnectHandlerRef.current;
      if (previousDevice && previousHandler) {
        previousDevice.removeEventListener(
          "gattserverdisconnected",
          previousHandler
        );
      }

      bleDeviceRef.current = device;
      appendLog("info", `Selected device: ${device.name ?? "unknown"}`);
      appendLog("info", `UUID profile loaded: ${UART_UUID_PROFILE.id}`);

      const server = await device.gatt?.connect();
      if (!server) {
        throw new Error("Failed to connect GATT server.");
      }

      const service = await resolveUartService(server);
      appendLog("info", `Resolved service UUID: ${service.uuid}`);

      const discoveredCharacteristics = await service.getCharacteristics();
      appendLog(
        "info",
        `Service characteristics: ${
          discoveredCharacteristics.map(describeCharacteristic).join(" | ") ||
          "(none)"
        }`
      );

      const rx = await resolveUartRxCharacteristic(service);
      appendLog("info", `Resolved RX UUID: ${rx.uuid}`);
      appendLog("info", `Selected characteristic: ${describeCharacteristic(rx)}`);

      bleRxRef.current = rx;
      setBleStatus("connected");
      appendLog("info", "BLE UART connected.");
      appendLog(
        "info",
        `RX characteristic flags: write=${String(
          rx.properties.write
        )}, writeWithoutResponse=${String(rx.properties.writeWithoutResponse)}`
      );

      const disconnectHandler = () => {
        bleRxRef.current = null;
        setBleStatus("disconnected");
        appendLog("warn", "BLE disconnected unexpectedly.");
      };

      bleDisconnectHandlerRef.current = disconnectHandler;
      device.addEventListener("gattserverdisconnected", disconnectHandler);
    } catch (error) {
      setBleStatus("error");
      appendLog("error", `Failed to connect BLE: ${String(error)}`);
    }
  }, [appendLog]);

  const checkApiHealthWithRpc = useCallback(async () => {
    try {
      const statusClient = rpcClient as unknown as RpcStatusClient;
      const response = await statusClient.status.$get();
      if (!response.ok) {
        appendLog("error", `RPC health check failed: HTTP ${response.status}`);
        return;
      }
      const body = await response.json();
      appendLog("info", `RPC health check: ${JSON.stringify(body)}`);
    } catch (error) {
      appendLog("error", `RPC call failed: ${String(error)}`);
    }
  }, [appendLog, rpcClient]);

  const sendManualText = useCallback(async () => {
    const value = manualText.trim();
    if (!value) {
      appendLog("warn", "Manual text is empty.");
      return;
    }
    await writeUartText(value);
  }, [appendLog, manualText, writeUartText]);

  useEffect(
    () => () => {
      disconnectApi();
      disconnectBle();
    },
    [disconnectApi, disconnectBle]
  );

  return {
    apiBaseUrl,
    eventsWsUrl,
    apiStatus,
    bleStatus,
    lastPosition,
    lastSignal,
    manualText,
    logEntries,
    setManualText,
    connectApi,
    disconnectApi,
    checkApiHealthWithRpc,
    connectBle,
    disconnectBle,
    sendManualText,
  };
};
