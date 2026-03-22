export function App() {
  const bridgeVersion = (globalThis as { kt3Desktop?: { version?: string } }).kt3Desktop?.version ?? 'unavailable';

  return (
    <main className="app-shell">
      <section className="app-card">
        <p className="app-eyebrow">KT3 Desktop</p>
        <h1>React runtime scaffold is ready</h1>
        <p className="app-copy">
          This shell only proves the new renderer boundary. Business pages, plugin workspace and session views are not
          landed yet.
        </p>
        <dl className="app-grid">
          <div>
            <dt>Renderer</dt>
            <dd>@kt3/desktop-renderer</dd>
          </div>
          <div>
            <dt>Preload bridge</dt>
            <dd>{bridgeVersion}</dd>
          </div>
          <div>
            <dt>Host mode</dt>
            <dd>{import.meta.env.DEV ? 'development' : 'production build'}</dd>
          </div>
          <div>
            <dt>Next focus</dt>
            <dd>registry/plugin-control/private-service client gateways</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
