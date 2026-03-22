import { useEffect, useState } from 'react';

type DesktopBridgeApi = {
  version: string;
  ping(): string;
  getRuntimeSummary(): Promise<{
    identity: { appName: string; appVersion: string; deviceId: string };
    options: { mode: 'development' | 'production' | 'test'; runtimeMode: 'official' | 'private' };
    services: Array<{ serviceName: string; baseUrl: string }>;
    modules: Array<{ moduleId: string; version: string }>;
    plugins: Array<{ pluginId: string; version: string; platform: string; targetViewId: string; lifecycleStages: string[] }>;
    debug: {
      state: 'idle' | 'attached';
      pluginId?: string;
      sessionId?: string;
      runtimeInjectionDiagnostics?: {
        expectedPlatforms: string[];
        coveredPlatforms: string[];
        missingPlatforms: string[];
        platformDiagnostics: Array<{
          platform: string;
          expected: boolean;
          available: boolean;
          coverage: 'missing' | 'partial' | 'full';
          injectionStatus: 'planned' | 'wired' | 'validated' | 'missing';
          source?: 'legacy-extraction' | 'native-design';
          stageCount: number;
          wiredStageCount: number;
          validatedStageCount: number;
          missingStages: string[];
        }>;
      };
    };
    translation?: {
      defaultProvider: string;
      fallbackChain: string[];
      modeProviders: Record<string, string>;
      availableProviders: string[];
      lastRequestId?: string;
      lastResolvedProvider?: string;
      lastTranslatedText?: string;
      lastReplySuggestionCount?: number;
      lastMode?: string;
      lastContextUsed?: boolean;
      meteringTotals: {
        requestCount: number;
        successCount: number;
        failureCount: number;
        billableCharCount: number;
      };
    };
    proxy?: { mode: string; selectedNodeId?: string | null; candidateNodeIds: string[] };
    runtimeInjections?: Array<{
      platform: string;
      status: 'planned' | 'wired' | 'validated';
      source: 'legacy-extraction' | 'native-design';
      stages: Array<{
        stageId: string;
        status: 'planned' | 'wired' | 'validated';
        selectorHints?: string[];
        hostSeams?: string[];
        legacyAnchors?: string[];
        notes?: string[];
      }>;
    }>;
    privateSync?: { status: 'idle' | 'success' | 'failed'; lastBatchSize: number; acceptedCount?: number; rejectedCount?: number; lastError?: string };
    privateMode?: {
      runtimeMode: 'official' | 'private';
      sendGatePolicy: {
        mode: string;
        requireTranslationBeforeSend: boolean;
        blockOnHighRisk: boolean;
        notifyOnRisk: boolean;
      };
      policySource: 'local-default' | 'service-context';
      mirrorIntentCount: number;
      mirrorSentCount: number;
      mirrorFailedCount: number;
      riskIntentCount: number;
      riskSentCount: number;
      riskFailedCount: number;
      notificationIntentCount: number;
      notificationSentCount: number;
      notificationFailedCount: number;
      serviceContext?: {
        tenantId: string;
        tenantSlug: string;
        runtimeMode: 'official' | 'private';
        privateEnabled: boolean;
        updatedAt: string;
        translationDefaultProvider?: string;
        translationModeProviders?: Record<string, string>;
      };
      serviceContextLastError?: string;
      lastBlockedReason?: string;
    };
    conversationPipeline: {
      attached: boolean;
      sendGateDefaultMode: string;
      eventCount: number;
      checkpointCount: number;
      lastEventType?: string;
      lastConversationId?: string;
      lastCheckpoint?: {
        partitionKey: string;
        checkpointKey: string;
        dedupeKey: string;
        lastEventId: string;
        lastEventType: string;
        lastMessageId?: string;
        lastClientMessageId?: string;
        lastSeq: number;
        updatedAt: string;
      };
      dedupe: {
        rule: string;
        keyCount: number;
        duplicateCount: number;
        lastAcceptedKey?: string;
        lastDuplicateKey?: string;
      };
    };
  }>;
};

type RuntimeSummary = Awaited<ReturnType<DesktopBridgeApi['getRuntimeSummary']>>;

declare global {
  interface Window {
    kt3Desktop?: DesktopBridgeApi;
  }
}

export function App() {
  const bridge = window.kt3Desktop;
  const bridgeVersion = bridge?.version ?? 'unavailable';
  const [summary, setSummary] = useState<RuntimeSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const telegramPlugin = summary?.plugins.find((plugin) => plugin.pluginId === 'telegram');
  const whatsappPlugin = summary?.plugins.find((plugin) => plugin.pluginId === 'whatsapp');
  const linePlugin = summary?.plugins.find((plugin) => plugin.pluginId === 'line');
  const runtimeInjections = summary?.runtimeInjections ?? [];

  useEffect(() => {
    let active = true;
    let timer: number | undefined;

    async function load() {
      if (!bridge) {
        setError('preload bridge unavailable');
        return;
      }

      try {
        const runtimeSummary = await bridge.getRuntimeSummary();
        if (active) {
          setSummary(runtimeSummary);
          setError(null);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'runtime summary load failed');
        }
      }
    }

    void load();
    timer = window.setInterval(() => {
      void load();
    }, 1500);

    return () => {
      active = false;
      if (timer) {
        window.clearInterval(timer);
      }
    };
  }, [bridge]);

  return (
    <main className="app-shell">
      <section className="app-card">
        <p className="app-eyebrow">KT3 Desktop</p>
        <h1>Telegram and WhatsApp runtime injection are now running on the new bridge</h1>
        <p className="app-copy">
          当前页面不展示业务工作台，而是验证 `desktop-main / preload / renderer / host-core / plugin-host / module-host`
          已经把 Telegram 和 WhatsApp 都推进到真实 runtime bridge + hidden fixture 注入；LINE 仍保持 pilot seam / descriptor 基线，
          后续继续按 Telegram {'->'} WhatsApp {'->'} LINE 的顺序推进真实页面运行时接入。
        </p>
        <dl className="app-grid">
          <div>
            <dt>Preload bridge</dt>
            <dd>{bridgeVersion}</dd>
          </div>
          <div>
            <dt>Host mode</dt>
            <dd>{summary ? `${summary.options.mode} / ${summary.options.runtimeMode}` : import.meta.env.DEV ? 'development' : 'production build'}</dd>
          </div>
          <div>
            <dt>Loaded modules</dt>
            <dd>{summary ? summary.modules.map((module) => module.moduleId).join(', ') || '-' : 'loading'}</dd>
          </div>
          <div>
            <dt>Loaded plugins</dt>
            <dd>{summary ? summary.plugins.map((plugin) => `${plugin.pluginId}@${plugin.version}`).join(', ') || '-' : 'loading'}</dd>
          </div>
        </dl>

        {error ? <p className="app-error">{error}</p> : null}

        {summary ? (
          <section className="app-panels">
            <article className="app-panel">
              <h2>Pilot Plugins</h2>
              <p>Telegram 视图：{telegramPlugin?.targetViewId ?? '-'}</p>
              <p>Telegram 生命周期：{telegramPlugin?.lifecycleStages.join(' -> ') ?? '-'}</p>
              <p>WhatsApp 视图：{whatsappPlugin?.targetViewId ?? '-'}</p>
              <p>WhatsApp 生命周期：{whatsappPlugin?.lifecycleStages.join(' -> ') ?? '-'}</p>
              <p>LINE 视图：{linePlugin?.targetViewId ?? '-'}</p>
              <p>LINE 生命周期：{linePlugin?.lifecycleStages.join(' -> ') ?? '-'}</p>
              <p>事件数：{summary.conversationPipeline.eventCount}</p>
              <p>Checkpoint 数：{summary.conversationPipeline.checkpointCount}</p>
              <p>最近事件：{summary.conversationPipeline.lastEventType ?? '-'}</p>
              <p>最近 checkpoint：{summary.conversationPipeline.lastCheckpoint?.partitionKey ?? '-'}</p>
              <p>去重规则：{summary.conversationPipeline.dedupe.rule}</p>
              <p>去重命中：{summary.conversationPipeline.dedupe.duplicateCount}</p>
              <p>发送拦截默认模式：{summary.conversationPipeline.sendGateDefaultMode}</p>
            </article>

            <article className="app-panel">
              <h2>Runtime Injections</h2>
              <p>已接平台：{runtimeInjections.map((item) => item.platform).join(', ') || '-'}</p>
              <ul className="app-list">
                {runtimeInjections.map((injection) => (
                  <li key={injection.platform}>
                    <strong>
                      {injection.platform} / {injection.status}
                    </strong>
                    <span>{injection.source}</span>
                    <ul className="app-list">
                      {injection.stages.map((stage) => (
                        <li key={`${injection.platform}-${stage.stageId}`}>
                          <strong>{stage.stageId}</strong>
                          <span>
                            {stage.status}
                            {stage.selectorHints?.length ? ` / ${stage.selectorHints.join(', ')}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </article>

            <article className="app-panel">
              <h2>Debug Agent</h2>
              <p>状态：{summary.debug.state}</p>
              <p>预期平台：{summary.debug.runtimeInjectionDiagnostics?.expectedPlatforms.join(', ') ?? '-'}</p>
              <p>已覆盖平台：{summary.debug.runtimeInjectionDiagnostics?.coveredPlatforms.join(', ') ?? '-'}</p>
              <p>缺失平台：{summary.debug.runtimeInjectionDiagnostics?.missingPlatforms.join(', ') ?? '-'}</p>
              <ul className="app-list">
                {(summary.debug.runtimeInjectionDiagnostics?.platformDiagnostics ?? []).map((diagnostic) => (
                  <li key={diagnostic.platform}>
                    <strong>
                      {diagnostic.platform} / {diagnostic.coverage}
                    </strong>
                    <span>
                      {diagnostic.injectionStatus}
                      {diagnostic.source ? ` / ${diagnostic.source}` : ''}
                    </span>
                    <span>
                      stages: {diagnostic.stageCount}, wired: {diagnostic.wiredStageCount}, validated:{' '}
                      {diagnostic.validatedStageCount}
                    </span>
                    <span>missing: {diagnostic.missingStages.join(', ') || '-'}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="app-panel">
              <h2>Translation / Proxy</h2>
              <p>默认翻译：{summary.translation?.defaultProvider ?? '-'}</p>
              <p>翻译回退链：{summary.translation?.fallbackChain.join(' -> ') ?? '-'}</p>
              <p>模式覆盖：{summary.translation ? Object.entries(summary.translation.modeProviders).map(([mode, provider]) => `${mode}:${provider}`).join(', ') || '-' : '-'}</p>
              <p>已装配 provider：{summary.translation?.availableProviders.join(', ') ?? '-'}</p>
              <p>最近命中 provider：{summary.translation?.lastResolvedProvider ?? '-'}</p>
              <p>最近翻译：{summary.translation?.lastTranslatedText ?? '-'}</p>
              <p>最近上下文：{summary.translation?.lastContextUsed ? 'yes' : 'no'}</p>
              <p>最近回复建议数：{summary.translation?.lastReplySuggestionCount ?? 0}</p>
              <p>累计计量：{summary.translation ? `${summary.translation.meteringTotals.requestCount}/${summary.translation.meteringTotals.successCount}/${summary.translation.meteringTotals.failureCount}/${summary.translation.meteringTotals.billableCharCount}` : '-'}</p>
              <p>代理模式：{summary.proxy?.mode ?? '-'}</p>
              <p>当前代理：{summary.proxy?.selectedNodeId ?? '-'}</p>
            </article>

            <article className="app-panel">
              <h2>Service Gateways / Private Sync</h2>
              <p>镜像状态：{summary.privateSync?.status ?? '-'}</p>
              <p>镜像批次：{summary.privateSync?.lastBatchSize ?? 0}</p>
              <p>镜像结果：{summary.privateSync ? `${summary.privateSync.acceptedCount ?? 0}/${summary.privateSync.rejectedCount ?? 0}` : '-'}</p>
              <p>镜像错误：{summary.privateSync?.lastError ?? '-'}</p>
              <p>私有模式：{summary.privateMode?.runtimeMode ?? '-'}</p>
              <p>发送策略：{summary.privateMode?.sendGatePolicy.mode ?? '-'}</p>
              <p>策略来源：{summary.privateMode?.policySource ?? '-'}</p>
              <p>镜像意图：{summary.privateMode ? `${summary.privateMode.mirrorIntentCount}/${summary.privateMode.mirrorSentCount}/${summary.privateMode.mirrorFailedCount}` : '-'}</p>
              <p>风险意图：{summary.privateMode ? `${summary.privateMode.riskIntentCount}/${summary.privateMode.riskSentCount}/${summary.privateMode.riskFailedCount}` : '-'}</p>
              <p>通知意图：{summary.privateMode ? `${summary.privateMode.notificationIntentCount}/${summary.privateMode.notificationSentCount}/${summary.privateMode.notificationFailedCount}` : '-'}</p>
              <p>服务端租户：{summary.privateMode?.serviceContext?.tenantSlug ?? '-'}</p>
              <p>服务端模式：{summary.privateMode?.serviceContext ? `${summary.privateMode.serviceContext.runtimeMode}/${summary.privateMode.serviceContext.privateEnabled ? 'enabled' : 'disabled'}` : '-'}</p>
              <p>服务端同步：{summary.privateMode?.serviceContext?.updatedAt ?? '-'}</p>
              <p>
                服务端翻译提示：
                {summary.privateMode?.serviceContext?.translationDefaultProvider
                  ? `${summary.privateMode.serviceContext.translationDefaultProvider} / ${
                      summary.privateMode.serviceContext.translationModeProviders
                        ? Object.entries(summary.privateMode.serviceContext.translationModeProviders)
                            .map(([mode, provider]) => `${mode}:${provider}`)
                            .join(', ')
                        : '-'
                    }`
                  : '-'}
              </p>
              <p>服务端错误：{summary.privateMode?.serviceContextLastError ?? '-'}</p>
              <p>最近阻断：{summary.privateMode?.lastBlockedReason ?? '-'}</p>
              <ul className="app-list">
                {summary.services.map((service) => (
                  <li key={service.serviceName}>
                    <strong>{service.serviceName}</strong>
                    <span>{service.baseUrl}</span>
                  </li>
                ))}
              </ul>
            </article>
          </section>
        ) : null}
      </section>
    </main>
  );
}
