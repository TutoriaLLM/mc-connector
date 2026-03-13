import type { LogEntry } from "../types";

type LogsPanelProps = {
  logs: LogEntry[];
};

export const LogsPanel = ({ logs }: LogsPanelProps) => {
  return (
    <section className="panel">
      <h2>Logs</h2>
      <ul className="logs">
        {logs.map((entry) => (
          <li key={entry.id} data-level={entry.level}>
            [{entry.level}] {entry.message}
          </li>
        ))}
      </ul>
    </section>
  );
};
