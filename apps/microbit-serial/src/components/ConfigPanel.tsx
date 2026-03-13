type ConfigPanelProps = {
  apiBaseUrl: string;
  eventsWsUrl: string;
};

export const ConfigPanel = ({ apiBaseUrl, eventsWsUrl }: ConfigPanelProps) => {
  return (
    <section className="panel">
      <h2>Config</h2>
      <p>
        API Base URL: <code>{apiBaseUrl}</code>
      </p>
      <p>
        Events WS URL: <code>{eventsWsUrl}</code>
      </p>
    </section>
  );
};
