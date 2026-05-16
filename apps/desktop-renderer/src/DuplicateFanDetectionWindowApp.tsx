import {
  isChineseDesktopUiLocale,
  normalizeDesktopUiLocale,
  resolveDateTimeLocale,
  resolveDesktopUiLocalizedText
} from './i18n/locales';
import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Divider,
  Group,
  Select,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea
} from '@mantine/core';
import {
  IconCopy,
  IconHistory,
  IconPlayerPlay,
  IconSearch,
  IconTrash,
  IconUpload,
  IconUsersGroup,
  IconX
} from '@tabler/icons-react';
import type {
  DesktopDuplicateFanDetectionModeV1,
  DesktopDuplicateFanPlatformV1,
  DesktopDuplicateFanWorkbenchBatchDetailV1,
  DesktopDuplicateFanWorkbenchImportRequestV1,
  DesktopDuplicateFanWorkbenchItemStatusV1,
  DesktopDuplicateFanWorkbenchItemV1,
  DesktopDuplicateFanWorkbenchRestoreBatchRequestV1,
  DesktopDuplicateFanWorkbenchRunRequestV1,
  DesktopDuplicateFanWorkbenchSnapshotV1
} from '@kt4/contracts';
import {
  ThemedModal,
  themedComboboxProps,
  themedFieldClassNames,
  themedSelectClassNames
} from './components/shared/themed-mantine';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import {
  DUPLICATE_FAN_BATCH_LIMIT,
  parseDuplicateFanBatchInput
} from './duplicate-fan-batch-input';

type Locale = import('./i18n/locales').DesktopUiLocale;
type WorkbenchTab = 'current' | 'history';
type CurrentFilter = 'all' | DesktopDuplicateFanWorkbenchItemStatusV1;

export interface DuplicateFanDetectionBridgeApi {
  onDuplicateFanDetectionThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
  getDuplicateFanWorkbenchSnapshot?(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  importDuplicateFanCurrentItems?(
    args: DesktopDuplicateFanWorkbenchImportRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  clearDuplicateFanCurrentItems?(): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  deleteDuplicateFanCurrentItem?(args: { id: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  runDuplicateFanCurrentBatch?(args?: DesktopDuplicateFanWorkbenchRunRequestV1): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  getDuplicateFanBatchDetail?(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchBatchDetailV1 | null>;
  deleteDuplicateFanBatch?(args: { batchId: string }): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
  restoreDuplicateFanBatch?(
    args: DesktopDuplicateFanWorkbenchRestoreBatchRequestV1
  ): Promise<DesktopDuplicateFanWorkbenchSnapshotV1>;
}

export interface DuplicateFanContextPayload {
  platform?: DesktopDuplicateFanPlatformV1 | null;
  instanceId?: string | null;
  accountUid?: string | null;
  conversationId?: string | null;
  peerId?: string | null;
  username?: string | null;
  phone?: string | null;
  externalUid?: string | null;
}

export interface DuplicateFanDetectionPanelProps {
  bridge?: DuplicateFanDetectionBridgeApi;
  locale: Locale;
  theme: DesktopWindowTheme;
  initialContext?: DuplicateFanContextPayload | null;
  embedded?: boolean;
  onClose?: () => void;
}

const EMPTY_SNAPSHOT: DesktopDuplicateFanWorkbenchSnapshotV1 = {
  currentItems: [],
  batches: []
};

function resolveLocale(value: string | null): Locale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function trimString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function parseContextPayload(raw: string | null): DuplicateFanContextPayload | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as DuplicateFanContextPayload;
    return {
      platform: parsed.platform === 'whatsapp' || parsed.platform === 'telegram' ? parsed.platform : null,
      instanceId: trimString(parsed.instanceId) || null,
      accountUid: trimString(parsed.accountUid) || null,
      conversationId: trimString(parsed.conversationId) || null,
      peerId: trimString(parsed.peerId) || null,
      username: trimString(parsed.username) || null,
      phone: trimString(parsed.phone) || null,
      externalUid: trimString(parsed.externalUid) || null
    };
  } catch {
    return null;
  }
}

function normalizeDesktopBridgeError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim() || 'request_failed';
}

function resolveInitialDetectionMode(context: DuplicateFanContextPayload | null): DesktopDuplicateFanDetectionModeV1 {
  if (context?.externalUid || context?.peerId) {
    return 'external_uid';
  }
  if (context?.username) {
    return 'username';
  }
  return 'contact';
}

function buildInitialImportInput(context: DuplicateFanContextPayload | null) {
  const candidates = [
    context?.phone,
    context?.externalUid ?? context?.peerId,
    context?.username
  ]
    .map((item) => trimString(item))
    .filter(Boolean);
  return candidates.join('\n');
}

function buildInputClassNames(extraInputClassName?: string) {
  return {
    ...themedFieldClassNames,
    input: extraInputClassName
      ? `${themedFieldClassNames.input} ${extraInputClassName}`
      : themedFieldClassNames.input
  };
}

const DUPLICATE_FAN_STATUS_LABELS: Record<DesktopDuplicateFanWorkbenchItemStatusV1, Parameters<typeof resolveDesktopUiLocalizedText>[1]> = {
  pending: {
    'zh-CN': '待检测',
    'en-US': 'Pending',
    'zh-TW': '待檢測',
    'ja-JP': '未確認',
    'ko-KR': '검사 대기',
    'th-TH': 'รอตรวจ',
    'vi-VN': 'Chờ kiểm tra',
    'id-ID': 'Menunggu',
    'es-ES': 'Pendiente',
    'pt-BR': 'Pendente'
  },
  running: {
    'zh-CN': '检测中',
    'en-US': 'Checking',
    'zh-TW': '檢測中',
    'ja-JP': '確認中',
    'ko-KR': '검사 중',
    'th-TH': 'กำลังตรวจ',
    'vi-VN': 'Đang kiểm tra',
    'id-ID': 'Memeriksa',
    'es-ES': 'Comprobando',
    'pt-BR': 'Verificando'
  },
  clean: {
    'zh-CN': '无重粉',
    'en-US': 'Clean',
    'zh-TW': '無重粉',
    'ja-JP': '重複なし',
    'ko-KR': '중복 없음',
    'th-TH': 'ไม่ซ้ำ',
    'vi-VN': 'Không trùng',
    'id-ID': 'Tidak duplikat',
    'es-ES': 'Sin duplicado',
    'pt-BR': 'Sem duplicidade'
  },
  duplicate: {
    'zh-CN': '重粉',
    'en-US': 'Duplicate',
    'zh-TW': '重粉',
    'ja-JP': '重複',
    'ko-KR': '중복',
    'th-TH': 'ซ้ำ',
    'vi-VN': 'Trùng',
    'id-ID': 'Duplikat',
    'es-ES': 'Duplicado',
    'pt-BR': 'Duplicado'
  },
  invalid: {
    'zh-CN': '无效',
    'en-US': 'Invalid',
    'zh-TW': '無效',
    'ja-JP': '無効',
    'ko-KR': '잘못됨',
    'th-TH': 'ไม่ถูกต้อง',
    'vi-VN': 'Không hợp lệ',
    'id-ID': 'Tidak valid',
    'es-ES': 'No válido',
    'pt-BR': 'Inválido'
  },
  failed: {
    'zh-CN': '失败',
    'en-US': 'Failed',
    'zh-TW': '失敗',
    'ja-JP': '失敗',
    'ko-KR': '실패',
    'th-TH': 'ล้มเหลว',
    'vi-VN': 'Thất bại',
    'id-ID': 'Gagal',
    'es-ES': 'Fallido',
    'pt-BR': 'Falhou'
  }
};

const DUPLICATE_FAN_BATCH_STATUS_LABELS: Record<DesktopDuplicateFanWorkbenchBatchDetailV1['status'], Parameters<typeof resolveDesktopUiLocalizedText>[1]> = {
  running: DUPLICATE_FAN_STATUS_LABELS.running,
  completed: {
    'zh-CN': '已完成',
    'en-US': 'Completed',
    'zh-TW': '已完成',
    'ja-JP': '完了',
    'ko-KR': '완료',
    'th-TH': 'เสร็จแล้ว',
    'vi-VN': 'Đã hoàn tất',
    'id-ID': 'Selesai',
    'es-ES': 'Completado',
    'pt-BR': 'Concluído'
  },
  partial_failed: {
    'zh-CN': '部分失败',
    'en-US': 'Partial failed',
    'zh-TW': '部分失敗',
    'ja-JP': '一部失敗',
    'ko-KR': '일부 실패',
    'th-TH': 'ล้มเหลวบางส่วน',
    'vi-VN': 'Lỗi một phần',
    'id-ID': 'Sebagian gagal',
    'es-ES': 'Fallo parcial',
    'pt-BR': 'Falha parcial'
  },
  failed: DUPLICATE_FAN_STATUS_LABELS.failed,
  interrupted: {
    'zh-CN': '已中断',
    'en-US': 'Interrupted',
    'zh-TW': '已中斷',
    'ja-JP': '中断',
    'ko-KR': '중단됨',
    'th-TH': 'ถูกขัดจังหวะ',
    'vi-VN': 'Đã gián đoạn',
    'id-ID': 'Terputus',
    'es-ES': 'Interrumpido',
    'pt-BR': 'Interrompido'
  }
};

const DUPLICATE_FAN_KIND_LABELS: Record<DesktopDuplicateFanWorkbenchItemV1['inputKind'], Parameters<typeof resolveDesktopUiLocalizedText>[1]> = {
  phone: {
    'zh-CN': '手机号',
    'en-US': 'Phone',
    'zh-TW': '手機號',
    'ja-JP': '電話番号',
    'ko-KR': '전화번호',
    'th-TH': 'เบอร์โทร',
    'vi-VN': 'Số điện thoại',
    'id-ID': 'Nomor telepon',
    'es-ES': 'Teléfono',
    'pt-BR': 'Telefone'
  },
  email: {
    'zh-CN': '邮箱',
    'en-US': 'Email',
    'zh-TW': '信箱',
    'ja-JP': 'メール',
    'ko-KR': '이메일',
    'th-TH': 'อีเมล',
    'vi-VN': 'Email',
    'id-ID': 'Email',
    'es-ES': 'Correo',
    'pt-BR': 'Email'
  },
  external_uid: {
    'zh-CN': '平台 ID',
    'en-US': 'Platform ID',
    'zh-TW': '平台 ID',
    'ja-JP': 'プラットフォーム ID',
    'ko-KR': '플랫폼 ID',
    'th-TH': 'ID แพลตฟอร์ม',
    'vi-VN': 'ID nền tảng',
    'id-ID': 'ID platform',
    'es-ES': 'ID de plataforma',
    'pt-BR': 'ID da plataforma'
  },
  username: {
    'zh-CN': 'Username',
    'en-US': 'Username',
    'zh-TW': 'Username',
    'ja-JP': 'Username',
    'ko-KR': 'Username',
    'th-TH': 'Username',
    'vi-VN': 'Username',
    'id-ID': 'Username',
    'es-ES': 'Username',
    'pt-BR': 'Username'
  }
};

function statusLabel(status: DesktopDuplicateFanWorkbenchItemStatusV1, locale: Locale) {
  return resolveDesktopUiLocalizedText(locale, DUPLICATE_FAN_STATUS_LABELS[status]);
}

function statusColor(status: DesktopDuplicateFanWorkbenchItemStatusV1) {
  switch (status) {
    case 'clean':
      return 'green';
    case 'duplicate':
      return 'red';
    case 'running':
      return 'blue';
    case 'failed':
    case 'invalid':
      return 'orange';
    default:
      return 'gray';
  }
}

function batchStatusLabel(status: DesktopDuplicateFanWorkbenchBatchDetailV1['status'], locale: Locale) {
  return resolveDesktopUiLocalizedText(locale, DUPLICATE_FAN_BATCH_STATUS_LABELS[status]);
}

function kindLabel(kind: DesktopDuplicateFanWorkbenchItemV1['inputKind'], locale: Locale) {
  return resolveDesktopUiLocalizedText(locale, DUPLICATE_FAN_KIND_LABELS[kind]);
}

function formatDateTime(value: string | undefined, locale: Locale) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const dateLocale = resolveDateTimeLocale(locale);
  return `${date.toLocaleDateString(dateLocale)} ${date.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' })}`;
}

function buildCopyText(items: DesktopDuplicateFanWorkbenchItemV1[]) {
  return items.map((item) => item.rawInput).join('\n');
}

function shouldShowNormalizedValue(item: DesktopDuplicateFanWorkbenchItemV1) {
  return item.normalizedValue.trim().toLowerCase() !== item.rawInput.trim().toLowerCase();
}

function hasCheckedResult(status: DesktopDuplicateFanWorkbenchItemStatusV1) {
  return status === 'clean' || status === 'duplicate' || status === 'invalid' || status === 'failed';
}

function countByStatus(items: DesktopDuplicateFanWorkbenchItemV1[]) {
  return items.reduce(
    (acc, item) => {
      acc[item.status] += 1;
      return acc;
    },
    {
      pending: 0,
      running: 0,
      clean: 0,
      duplicate: 0,
      invalid: 0,
      failed: 0
    } satisfies Record<DesktopDuplicateFanWorkbenchItemStatusV1, number>
  );
}

function resolveRunErrorText(error: string | null, locale: Locale) {
  if (!error) {
    return '';
  }
  if (error === 'duplicate_fan_no_pending_items') {
    return isChineseDesktopUiLocale(locale) ? '没有待检测数据' : 'No pending items';
  }
  if (error === 'auth_required' || error === 'duplicate_fan_auth_required') {
    return isChineseDesktopUiLocale(locale) ? '当前登录态不可用，请重新登录后再试' : 'Sign in again first';
  }
  return isChineseDesktopUiLocale(locale) ? '操作失败，请稍后重试' : 'Action failed. Try again later.';
}

export function DuplicateFanDetectionPanel(props: DuplicateFanDetectionPanelProps) {
  const {
    bridge,
    locale,
    theme,
    initialContext = null,
    embedded = false,
    onClose
  } = props;
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('current');
  const [snapshot, setSnapshot] = useState<DesktopDuplicateFanWorkbenchSnapshotV1>(EMPTY_SNAPSHOT);
  const [selectedBatch, setSelectedBatch] = useState<DesktopDuplicateFanWorkbenchBatchDetailV1 | null>(null);
  const [currentFilter, setCurrentFilter] = useState<CurrentFilter>('all');
  const [importOpened, setImportOpened] = useState(false);
  const [importMode, setImportMode] = useState<DesktopDuplicateFanDetectionModeV1>(() => resolveInitialDetectionMode(initialContext));
  const [importPlatform, setImportPlatform] = useState<DesktopDuplicateFanPlatformV1 | ''>(() => initialContext?.platform ?? '');
  const [importInput, setImportInput] = useState(() => buildInitialImportInput(initialContext));
  const [actionState, setActionState] = useState<'idle' | 'loading'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const serviceReady = Boolean(
    bridge?.getDuplicateFanWorkbenchSnapshot &&
    bridge.importDuplicateFanCurrentItems &&
    bridge.runDuplicateFanCurrentBatch
  );
  const busy = actionState === 'loading' || snapshot.currentItems.some((item) => item.status === 'running');
  const statusCounts = useMemo(() => countByStatus(snapshot.currentItems), [snapshot.currentItems]);
  const filteredCurrentItems = useMemo(
    () => currentFilter === 'all'
      ? snapshot.currentItems
      : snapshot.currentItems.filter((item) => item.status === currentFilter),
    [currentFilter, snapshot.currentItems]
  );
  const pendingCount = statusCounts.pending + statusCounts.failed;
  const needsImportPlatform = importMode === 'external_uid' || importMode === 'username';
  const importParseResult = useMemo(
    () => parseDuplicateFanBatchInput({
      value: importInput,
      detectionMode: importMode,
      platform: importPlatform || undefined,
      locale
    }),
    [importInput, importMode, importPlatform, locale]
  );

  const platformOptions = useMemo(
    () => [
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'telegram', label: 'Telegram' }
    ],
    []
  );
  const detectionModeOptions = useMemo(
    () => [
      { value: 'contact', label: isChineseDesktopUiLocale(locale) ? '联系方式' : 'Contact' },
      { value: 'external_uid', label: isChineseDesktopUiLocale(locale) ? '平台 ID' : 'Platform ID' },
      { value: 'username', label: 'Username' }
    ],
    [locale]
  );
  const filterOptions = useMemo(
    () => [
      { value: 'all', label: isChineseDesktopUiLocale(locale) ? '全部' : 'All' },
      { value: 'pending', label: statusLabel('pending', locale) },
      { value: 'clean', label: statusLabel('clean', locale) },
      { value: 'duplicate', label: statusLabel('duplicate', locale) },
      { value: 'failed', label: statusLabel('failed', locale) }
    ],
    [locale]
  );

  const loadSnapshot = async () => {
    if (!bridge?.getDuplicateFanWorkbenchSnapshot) {
      setError(isChineseDesktopUiLocale(locale) ? '当前客户端未接入重粉检测工作台。' : 'Duplicate-fan workbench is unavailable.');
      return;
    }
    try {
      const next = await bridge.getDuplicateFanWorkbenchSnapshot();
      setSnapshot(next);
      setError(null);
    } catch (loadError) {
      setError(resolveRunErrorText(normalizeDesktopBridgeError(loadError), locale));
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [bridge, locale]);

  useEffect(() => {
    if (!serviceReady) {
      return undefined;
    }
    const refresh = () => {
      void loadSnapshot();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [bridge, locale, serviceReady]);

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = window.setTimeout(() => setMessage(null), 2200);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (embedded || !onClose) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [embedded, onClose]);

  const runAction = async (action: () => Promise<void>) => {
    setActionState('loading');
    setMessage(null);
    setError(null);
    try {
      await action();
    } catch (actionError) {
      setError(resolveRunErrorText(normalizeDesktopBridgeError(actionError), locale));
    } finally {
      setActionState('idle');
    }
  };

  const handleImport = async (mode: 'append' | 'replace') => {
    const importCurrentItems = bridge?.importDuplicateFanCurrentItems;
    if (!importCurrentItems) {
      setError(isChineseDesktopUiLocale(locale) ? '导入能力不可用' : 'Import is unavailable');
      return;
    }
    if (needsImportPlatform && !importPlatform) {
      setError(isChineseDesktopUiLocale(locale) ? '请选择平台' : 'Select a platform first');
      return;
    }
    if (importParseResult.stats.valid === 0 || importParseResult.stats.overLimit) {
      return;
    }
    await runAction(async () => {
      const next = await importCurrentItems({
        detectionMode: importMode,
        platform: importPlatform || undefined,
        mode,
        items: importParseResult.validItems
      });
      setSnapshot(next);
      setImportOpened(false);
      setActiveTab('current');
      setMessage(isChineseDesktopUiLocale(locale) ? '已导入' : 'Imported');
    });
  };

  const handleRun = async () => {
    const runCurrentBatch = bridge?.runDuplicateFanCurrentBatch;
    if (!runCurrentBatch || pendingCount === 0 || busy) {
      return;
    }
    await runAction(async () => {
      const next = await runCurrentBatch({
        currentAccountId: initialContext?.accountUid ?? undefined,
        currentInstanceId: initialContext?.instanceId ?? undefined,
        currentConversationId: initialContext?.conversationId ?? undefined
      });
      setSnapshot(next);
      setMessage(isChineseDesktopUiLocale(locale) ? '检测完成' : 'Detection complete');
    });
  };

  const handleClear = async () => {
    if (!bridge?.clearDuplicateFanCurrentItems || busy || snapshot.currentItems.length === 0) {
      return;
    }
    const confirmed = window.confirm(isChineseDesktopUiLocale(locale) ? '确定清空当前检测数据？历史记录不会删除。' : 'Clear current items? History will not be deleted.');
    if (!confirmed) {
      return;
    }
    await runAction(async () => {
      setSnapshot(await bridge.clearDuplicateFanCurrentItems!());
      setMessage(isChineseDesktopUiLocale(locale) ? '已清空当前检测' : 'Current items cleared');
    });
  };

  const handleDeleteCurrent = async (id: string) => {
    if (!bridge?.deleteDuplicateFanCurrentItem || busy) {
      return;
    }
    await runAction(async () => {
      setSnapshot(await bridge.deleteDuplicateFanCurrentItem!({ id }));
    });
  };

  const handleViewBatch = async (batchId: string) => {
    if (!bridge?.getDuplicateFanBatchDetail) {
      return;
    }
    await runAction(async () => {
      const detail = await bridge.getDuplicateFanBatchDetail!({ batchId });
      setSelectedBatch(detail);
    });
  };

  const handleDeleteBatch = async (batchId: string) => {
    if (!bridge?.deleteDuplicateFanBatch) {
      return;
    }
    const confirmed = window.confirm(isChineseDesktopUiLocale(locale) ? '确定删除这条历史检测？' : 'Delete this history batch?');
    if (!confirmed) {
      return;
    }
    await runAction(async () => {
      setSnapshot(await bridge.deleteDuplicateFanBatch!({ batchId }));
      if (selectedBatch?.batchId === batchId) {
        setSelectedBatch(null);
      }
    });
  };

  const handleRestoreBatch = async (mode: 'append' | 'replace') => {
    if (!bridge?.restoreDuplicateFanBatch || !selectedBatch) {
      return;
    }
    const confirmed = mode === 'replace'
      ? window.confirm(isChineseDesktopUiLocale(locale) ? '覆盖会清空当前检测数据，确定继续？' : 'Replace current items?')
      : true;
    if (!confirmed) {
      return;
    }
    await runAction(async () => {
      setSnapshot(await bridge.restoreDuplicateFanBatch!({
        batchId: selectedBatch.batchId,
        mode
      }));
      setActiveTab('current');
      setMessage(isChineseDesktopUiLocale(locale) ? '已恢复到当前检测' : 'Restored to current items');
    });
  };

  const handleCopyItems = async (items: DesktopDuplicateFanWorkbenchItemV1[], copiedText: string) => {
    const text = buildCopyText(items);
    if (!text.trim()) {
      setMessage(isChineseDesktopUiLocale(locale) ? '暂无可复制内容' : 'Nothing to copy');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setMessage(copiedText);
    } catch {
      setError(isChineseDesktopUiLocale(locale) ? '复制失败，请手动复制' : 'Copy failed. Copy manually instead.');
    }
  };

  return (
    <section
      className="duplicate-fan-window"
      data-embedded={embedded ? 'true' : 'false'}
      role="dialog"
      aria-modal={embedded ? 'false' : 'true'}
      aria-label={isChineseDesktopUiLocale(locale) ? '重粉检测' : 'Duplicate fan detection'}
    >
      <MessageToast message={message} />
      <header className={`duplicate-fan-window__header ${embedded ? '' : 'window-drag-region'}`.trim()}>
        <div className="duplicate-fan-window__heading">
          <span className="duplicate-fan-window__icon" aria-hidden="true">
            <IconUsersGroup size={18} />
          </span>
          <div>
            <h1>{isChineseDesktopUiLocale(locale) ? '重粉检测' : 'Duplicate fan detection'}</h1>
            <p>
              {isChineseDesktopUiLocale(locale)
                ? '导入待检测数据，按列表查看检测状态和历史批次。'
                : 'Import identifiers, then review status and history in lists.'}
            </p>
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            className="duplicate-fan-window__close window-no-drag"
            onClick={onClose}
            aria-label="Close"
          >
            <IconX size={16} />
          </button>
        ) : null}
      </header>

      <main className="duplicate-fan-window__body window-no-drag">
        <Stack gap="sm" className="duplicate-fan-window__content">
          <div className="duplicate-fan-workbench-title">
            <h2>{isChineseDesktopUiLocale(locale) ? '重粉检测' : 'Duplicate fan detection'}</h2>
            <p>
              {isChineseDesktopUiLocale(locale)
                ? '批量导入联系方式，按列表完成检测和历史追溯。'
                : 'Import contacts in batches, then review results and history.'}
            </p>
          </div>
          <Tabs
            value={activeTab}
            onChange={(value) => setActiveTab(value === 'history' ? 'history' : 'current')}
            className="duplicate-fan-workbench-tabs"
          >
            <Tabs.List>
              <Tabs.Tab value="current" leftSection={<IconSearch size={15} />}>
                {isChineseDesktopUiLocale(locale) ? '当前检测' : 'Current'}
              </Tabs.Tab>
              <Tabs.Tab value="history" leftSection={<IconHistory size={15} />}>
                {isChineseDesktopUiLocale(locale) ? '历史检测' : 'History'}
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="current" pt="sm">
              <Stack gap="sm">
                <Group justify="space-between" align="center" gap="sm" className="duplicate-fan-toolbar">
                  <Group gap="xs" className="duplicate-fan-window__stat-row">
                    <Badge variant="light" color="gray">{isChineseDesktopUiLocale(locale) ? `当前 ${snapshot.currentItems.length}` : `Current ${snapshot.currentItems.length}`}</Badge>
                    <Badge variant="light" color="green">{isChineseDesktopUiLocale(locale) ? `无重粉 ${statusCounts.clean}` : `Clean ${statusCounts.clean}`}</Badge>
                    <Badge variant="light" color="red">{isChineseDesktopUiLocale(locale) ? `重粉 ${statusCounts.duplicate}` : `Duplicate ${statusCounts.duplicate}`}</Badge>
                    <Badge variant="light" color="orange">{isChineseDesktopUiLocale(locale) ? `待处理 ${pendingCount}` : `Pending ${pendingCount}`}</Badge>
                  </Group>
                  <Group gap="xs" justify="flex-end">
                    <Select
                      value={currentFilter}
                      onChange={(value) => setCurrentFilter((value as CurrentFilter | null) ?? 'all')}
                      data={filterOptions}
                      classNames={themedSelectClassNames}
                      comboboxProps={themedComboboxProps}
                      className="duplicate-fan-filter-select"
                      allowDeselect={false}
                    />
                    <Button
                      variant="subtle"
                      leftSection={<IconCopy size={15} />}
                      onClick={() => void handleCopyItems(filteredCurrentItems, isChineseDesktopUiLocale(locale) ? '已复制当前列表' : 'Current rows copied')}
                      disabled={filteredCurrentItems.length === 0}
                    >
                      {isChineseDesktopUiLocale(locale) ? '复制' : 'Copy'}
                    </Button>
                    <Button
                      variant="light"
                      leftSection={<IconUpload size={15} />}
                      onClick={() => setImportOpened(true)}
                      disabled={busy || !serviceReady}
                    >
                      {isChineseDesktopUiLocale(locale) ? '导入数据' : 'Import'}
                    </Button>
                    <Button
                      className="duplicate-fan-run-button"
                      leftSection={<IconPlayerPlay size={15} />}
                      loading={busy}
                      onClick={() => void handleRun()}
                      disabled={!serviceReady || pendingCount === 0 || busy}
                    >
                      {isChineseDesktopUiLocale(locale) ? '开始检测' : 'Run'}
                    </Button>
                    <Button
                      variant="default"
                      leftSection={<IconTrash size={15} />}
                      onClick={() => void handleClear()}
                      disabled={busy || snapshot.currentItems.length === 0}
                    >
                      {isChineseDesktopUiLocale(locale) ? '清空' : 'Clear'}
                    </Button>
                  </Group>
                </Group>

                {error || !serviceReady ? (
                  <StatusLine
                    locale={locale}
                    serviceReady={serviceReady}
                    error={error}
                  />
                ) : null}

                <CurrentItemsTable
                  locale={locale}
                  items={filteredCurrentItems}
                  busy={busy}
                  onDelete={(id) => void handleDeleteCurrent(id)}
                />
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="history" pt="sm">
              <Stack gap="sm">
                <HistoryTable
                  locale={locale}
                  batches={snapshot.batches}
                  selectedBatchId={selectedBatch?.batchId ?? null}
                  onView={(batchId) => void handleViewBatch(batchId)}
                  onDelete={(batchId) => void handleDeleteBatch(batchId)}
                />
                <BatchDetail
                  locale={locale}
                  detail={selectedBatch}
                  onRestoreAppend={() => void handleRestoreBatch('append')}
                  onRestoreReplace={() => void handleRestoreBatch('replace')}
                  onCopyClean={(items) => void handleCopyItems(items, isChineseDesktopUiLocale(locale) ? '已复制无重粉' : 'Clean rows copied')}
                  onCopyDuplicate={(items) => void handleCopyItems(items, isChineseDesktopUiLocale(locale) ? '已复制重粉' : 'Duplicate rows copied')}
                />
              </Stack>
            </Tabs.Panel>
          </Tabs>
        </Stack>
      </main>

      <ImportModal
        locale={locale}
        opened={importOpened}
        detectionMode={importMode}
        platform={importPlatform}
        input={importInput}
        parseResult={importParseResult}
        modeOptions={detectionModeOptions}
        platformOptions={platformOptions}
        needsPlatform={needsImportPlatform}
        busy={actionState === 'loading'}
        theme={theme}
        onClose={() => setImportOpened(false)}
        onDetectionModeChange={(value) => setImportMode(value)}
        onPlatformChange={(value) => setImportPlatform(value)}
        onInputChange={(value) => setImportInput(value)}
        onAppend={() => void handleImport('append')}
        onReplace={() => void handleImport('replace')}
      />
    </section>
  );
}

function StatusLine(props: {
  locale: Locale;
  serviceReady: boolean;
  error: string | null;
}) {
  const text = props.error
    ? props.error
    : props.serviceReady
        ? isChineseDesktopUiLocale(props.locale)
          ? '当前草稿和历史检测会保存在本机。'
          : 'Current draft and history are saved locally.'
        : isChineseDesktopUiLocale(props.locale)
          ? '当前客户端未接入重粉检测工作台。'
          : 'Duplicate-fan workbench is unavailable.';
  return (
    <div className="duplicate-fan-status-line" data-tone={props.error ? 'danger' : 'muted'}>
      {text}
    </div>
  );
}

function MessageToast(props: { message: string | null }) {
  if (!props.message) {
    return null;
  }
  return (
    <div className="app-message-layer duplicate-fan-message-layer" aria-live="polite">
      <div className="app-message" data-tone="success" role="status">
        {props.message}
      </div>
    </div>
  );
}

function CurrentItemsTable(props: {
  locale: Locale;
  items: DesktopDuplicateFanWorkbenchItemV1[];
  busy: boolean;
  readonly?: boolean;
  onDelete?: (id: string) => void;
  onCopy?: (items: DesktopDuplicateFanWorkbenchItemV1[]) => void;
}) {
  if (!props.items.length) {
    return (
      <div className="duplicate-fan-empty-state">
        <strong>{isChineseDesktopUiLocale(props.locale) ? '暂无当前检测数据' : 'No current items'}</strong>
        <span>{isChineseDesktopUiLocale(props.locale) ? '点击导入数据开始批量检测。' : 'Import data to start batch detection.'}</span>
      </div>
    );
  }
  return (
    <div className="duplicate-fan-table-shell">
      {props.readonly && props.onCopy ? (
        <Group justify="flex-end" className="duplicate-fan-table-tools">
          <Button size="xs" variant="subtle" leftSection={<IconCopy size={14} />} onClick={() => props.onCopy?.(props.items)}>
            {isChineseDesktopUiLocale(props.locale) ? '复制列表' : 'Copy rows'}
          </Button>
        </Group>
      ) : null}
      <Table stickyHeader highlightOnHover className="duplicate-fan-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '输入内容' : 'Input'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '类型' : 'Type'}</Table.Th>
            {props.items.some((item) => item.platform) ? <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '平台' : 'Platform'}</Table.Th> : null}
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '状态' : 'Status'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '命中' : 'Hits'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '检测时间' : 'Checked'}</Table.Th>
            {!props.readonly ? <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '操作' : 'Action'}</Table.Th> : null}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {props.items.map((item) => {
            const checked = hasCheckedResult(item.status);
            const showPlatform = props.items.some((entry) => entry.platform);
            return (
              <Table.Tr key={item.id}>
                <Table.Td>
                  <div className="duplicate-fan-cell-main">
                    <strong title={item.rawInput}>{item.rawInput}</strong>
                    {shouldShowNormalizedValue(item) ? <span title={item.normalizedValue}>{item.normalizedValue}</span> : null}
                  </div>
                </Table.Td>
                <Table.Td>{kindLabel(item.inputKind, props.locale)}</Table.Td>
                {showPlatform ? (
                  <Table.Td>
                    <span className={item.platform ? undefined : 'duplicate-fan-muted-cell'}>{item.platform ?? '—'}</span>
                  </Table.Td>
                ) : null}
                <Table.Td>
                  <Badge variant="light" color={statusColor(item.status)}>
                    {statusLabel(item.status, props.locale)}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <span className={checked ? undefined : 'duplicate-fan-muted-cell'}>{checked ? item.matchCount : '—'}</span>
                </Table.Td>
                <Table.Td>
                  <span className={item.lastCheckedAt ? undefined : 'duplicate-fan-muted-cell'}>{formatDateTime(item.lastCheckedAt, props.locale).replace('-', '—')}</span>
                </Table.Td>
                {!props.readonly ? (
                  <Table.Td>
                    <Button
                      size="xs"
                      variant="subtle"
                      color="red"
                      disabled={props.busy}
                      onClick={() => props.onDelete?.(item.id)}
                    >
                      {isChineseDesktopUiLocale(props.locale) ? '删除' : 'Delete'}
                    </Button>
                  </Table.Td>
                ) : null}
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
    </div>
  );
}

function HistoryTable(props: {
  locale: Locale;
  batches: DesktopDuplicateFanWorkbenchSnapshotV1['batches'];
  selectedBatchId: string | null;
  onView: (batchId: string) => void;
  onDelete: (batchId: string) => void;
}) {
  if (!props.batches.length) {
    return (
      <div className="duplicate-fan-empty-state">
        <strong>{isChineseDesktopUiLocale(props.locale) ? '暂无历史检测' : 'No history'}</strong>
        <span>{isChineseDesktopUiLocale(props.locale) ? '开始检测后会自动保存历史批次。' : 'Detection batches are saved after runs.'}</span>
      </div>
    );
  }
  return (
    <div className="duplicate-fan-table-shell">
      <Table highlightOnHover className="duplicate-fan-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '检测时间' : 'Time'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '类型' : 'Mode'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '状态' : 'Status'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '总数' : 'Total'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '无重粉' : 'Clean'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '重粉' : 'Duplicate'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '失败' : 'Failed'}</Table.Th>
            <Table.Th>{isChineseDesktopUiLocale(props.locale) ? '操作' : 'Action'}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {props.batches.map((batch) => (
            <Table.Tr key={batch.batchId} data-selected={props.selectedBatchId === batch.batchId ? 'true' : 'false'}>
              <Table.Td>{formatDateTime(batch.createdAt, props.locale)}</Table.Td>
              <Table.Td>{batch.detectionMode === 'contact' ? (isChineseDesktopUiLocale(props.locale) ? '联系方式' : 'Contact') : batch.detectionMode}</Table.Td>
              <Table.Td>
                <Badge variant="light" color={batch.status === 'completed' ? 'green' : batch.status === 'running' ? 'blue' : 'orange'}>
                  {batchStatusLabel(batch.status, props.locale)}
                </Badge>
              </Table.Td>
              <Table.Td>{batch.total}</Table.Td>
              <Table.Td>{batch.clean}</Table.Td>
              <Table.Td>{batch.duplicate}</Table.Td>
              <Table.Td>{batch.failed + batch.invalid}</Table.Td>
              <Table.Td>
                <Group gap="xs" wrap="nowrap">
                  <Button size="xs" variant="light" onClick={() => props.onView(batch.batchId)}>
                    {isChineseDesktopUiLocale(props.locale) ? '详情' : 'Detail'}
                  </Button>
                  <Button size="xs" variant="subtle" color="red" onClick={() => props.onDelete(batch.batchId)}>
                    {isChineseDesktopUiLocale(props.locale) ? '删除' : 'Delete'}
                  </Button>
                </Group>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

function BatchDetail(props: {
  locale: Locale;
  detail: DesktopDuplicateFanWorkbenchBatchDetailV1 | null;
  onRestoreAppend: () => void;
  onRestoreReplace: () => void;
  onCopyClean: (items: DesktopDuplicateFanWorkbenchItemV1[]) => void;
  onCopyDuplicate: (items: DesktopDuplicateFanWorkbenchItemV1[]) => void;
}) {
  if (!props.detail) {
    return null;
  }
  const cleanItems = props.detail.items.filter((item) => item.status === 'clean');
  const duplicateItems = props.detail.items.filter((item) => item.status === 'duplicate');
  return (
    <section className="duplicate-fan-detail-panel">
      <Group justify="space-between" align="center" gap="sm">
        <div>
          <h2>{isChineseDesktopUiLocale(props.locale) ? '历史详情' : 'History detail'}</h2>
          <p>{formatDateTime(props.detail.createdAt, props.locale)}</p>
        </div>
        <Group gap="xs">
          <Button size="xs" variant="light" leftSection={<IconCopy size={14} />} onClick={() => props.onCopyClean(cleanItems)}>
            {isChineseDesktopUiLocale(props.locale) ? '复制无重粉' : 'Copy clean'}
          </Button>
          <Button size="xs" variant="light" leftSection={<IconCopy size={14} />} onClick={() => props.onCopyDuplicate(duplicateItems)}>
            {isChineseDesktopUiLocale(props.locale) ? '复制重粉' : 'Copy duplicate'}
          </Button>
          <Button size="xs" variant="default" onClick={props.onRestoreAppend}>
            {isChineseDesktopUiLocale(props.locale) ? '追加到当前' : 'Append'}
          </Button>
          <Button size="xs" variant="default" onClick={props.onRestoreReplace}>
            {isChineseDesktopUiLocale(props.locale) ? '覆盖当前' : 'Replace'}
          </Button>
        </Group>
      </Group>
      <Divider />
      <CurrentItemsTable
        locale={props.locale}
        items={props.detail.items}
        busy
        readonly
      />
    </section>
  );
}

function ImportModal(props: {
  locale: Locale;
  opened: boolean;
  detectionMode: DesktopDuplicateFanDetectionModeV1;
  platform: DesktopDuplicateFanPlatformV1 | '';
  input: string;
  parseResult: ReturnType<typeof parseDuplicateFanBatchInput>;
  modeOptions: Array<{ value: string; label: string }>;
  platformOptions: Array<{ value: string; label: string }>;
  needsPlatform: boolean;
  busy: boolean;
  theme: DesktopWindowTheme;
  onClose: () => void;
  onDetectionModeChange: (value: DesktopDuplicateFanDetectionModeV1) => void;
  onPlatformChange: (value: DesktopDuplicateFanPlatformV1 | '') => void;
  onInputChange: (value: string) => void;
  onAppend: () => void;
  onReplace: () => void;
}) {
  const disabled = props.busy ||
    props.parseResult.stats.valid === 0 ||
    props.parseResult.stats.overLimit ||
    (props.needsPlatform && !props.platform);
  return (
    <ThemedModal
      opened={props.opened}
      onClose={props.onClose}
      title={isChineseDesktopUiLocale(props.locale) ? '导入待检测数据' : 'Import data'}
      centered
      size="lg"
      theme={props.theme}
      classNames={{
        root: 'duplicate-fan-import-modal',
        content: 'duplicate-fan-import-modal__content',
        header: 'duplicate-fan-import-modal__header',
        title: 'duplicate-fan-import-modal__title',
        close: 'duplicate-fan-import-modal__close',
        body: 'duplicate-fan-import-modal__body'
      }}
    >
      <Stack gap="sm" className="duplicate-fan-import-modal__form">
        <Group grow align="flex-start">
          <Select
            label={isChineseDesktopUiLocale(props.locale) ? '检测类型' : 'Type'}
            value={props.detectionMode}
            data={props.modeOptions}
            onChange={(value) => props.onDetectionModeChange((value as DesktopDuplicateFanDetectionModeV1 | null) ?? 'contact')}
            classNames={themedSelectClassNames}
            comboboxProps={themedComboboxProps}
            allowDeselect={false}
          />
          {props.needsPlatform ? (
            <Select
              label={isChineseDesktopUiLocale(props.locale) ? '平台' : 'Platform'}
              value={props.platform}
              data={props.platformOptions}
              onChange={(value) => props.onPlatformChange((value as DesktopDuplicateFanPlatformV1 | null) ?? '')}
              classNames={themedSelectClassNames}
              comboboxProps={themedComboboxProps}
              placeholder={isChineseDesktopUiLocale(props.locale) ? '选择平台' : 'Select platform'}
              allowDeselect
            />
          ) : null}
        </Group>
        <Textarea
          minRows={9}
          maxRows={12}
          autosize
          value={props.input}
          onChange={(event) => props.onInputChange(event.currentTarget.value)}
          placeholder={isChineseDesktopUiLocale(props.locale) ? '一行一条，也支持逗号或分号分隔' : 'One per line. Comma and semicolon separators also work.'}
          classNames={buildInputClassNames('duplicate-fan-window__textarea-input')}
        />
        <Group gap="xs" className="duplicate-fan-window__stat-row">
          <Badge variant="light" color="gray">{isChineseDesktopUiLocale(props.locale) ? `总数 ${props.parseResult.stats.total}` : `Total ${props.parseResult.stats.total}`}</Badge>
          <Badge variant="light" color="green">{isChineseDesktopUiLocale(props.locale) ? `有效 ${props.parseResult.stats.valid}` : `Valid ${props.parseResult.stats.valid}`}</Badge>
          <Badge variant="light" color="yellow">{isChineseDesktopUiLocale(props.locale) ? `重复 ${props.parseResult.stats.duplicate}` : `Duplicate ${props.parseResult.stats.duplicate}`}</Badge>
          <Badge variant="light" color="orange">{isChineseDesktopUiLocale(props.locale) ? `忽略 ${props.parseResult.stats.invalid}` : `Ignored ${props.parseResult.stats.invalid}`}</Badge>
        </Group>
        <Text size="sm" c={props.parseResult.stats.overLimit ? 'orange' : 'dimmed'}>
          {props.parseResult.stats.overLimit
            ? isChineseDesktopUiLocale(props.locale)
              ? `单批最多 ${DUPLICATE_FAN_BATCH_LIMIT} 条有效输入。`
              : `Up to ${DUPLICATE_FAN_BATCH_LIMIT} valid inputs per batch.`
            : isChineseDesktopUiLocale(props.locale)
              ? '无效项不会进入当前检测列表。'
              : 'Invalid items are excluded from the current list.'}
        </Text>
        <Group justify="flex-end" className="duplicate-fan-import-modal__actions">
          <Button variant="default" onClick={props.onClose}>
            {isChineseDesktopUiLocale(props.locale) ? '取消' : 'Cancel'}
          </Button>
          <Button variant="light" disabled={disabled} loading={props.busy} onClick={props.onReplace}>
            {isChineseDesktopUiLocale(props.locale) ? '覆盖导入' : 'Replace'}
          </Button>
          <Button disabled={disabled} loading={props.busy} onClick={props.onAppend}>
            {isChineseDesktopUiLocale(props.locale) ? '追加导入' : 'Append'}
          </Button>
        </Group>
      </Stack>
    </ThemedModal>
  );
}

export function DuplicateFanDetectionWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: DuplicateFanDetectionBridgeApi }).kt4Desktop;
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const locale = resolveLocale(params.get('locale'));
  const initialContext = useMemo(() => parseContextPayload(params.get('context')), [params]);
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());

  useEffect(() => {
    document.title = isChineseDesktopUiLocale(locale) ? '重粉检测' : 'Duplicate fan detection';
  }, [locale]);

  useEffect(() => {
    document.documentElement.setAttribute('data-mantine-color-scheme', theme);
    document.documentElement.setAttribute('data-window-theme', theme);
    document.body.setAttribute('data-mantine-color-scheme', theme);
    document.body.setAttribute('data-window-theme', theme);
    document.documentElement.style.colorScheme = theme;
    document.body.style.colorScheme = theme;
    return () => {
      document.documentElement.removeAttribute('data-window-theme');
      document.body.removeAttribute('data-mantine-color-scheme');
      document.body.removeAttribute('data-window-theme');
      document.body.style.removeProperty('color-scheme');
    };
  }, [theme]);

  useEffect(() => {
    return bridge?.onDuplicateFanDetectionThemeChanged?.((payload) => {
      setTheme(resolveWindowTheme(payload.theme));
    });
  }, [bridge]);

  useEffect(() => {
    document.documentElement.classList.add('duplicate-fan-scroll-page');
    document.body.classList.add('duplicate-fan-scroll-page');
    return () => {
      document.documentElement.classList.remove('duplicate-fan-scroll-page');
      document.body.classList.remove('duplicate-fan-scroll-page');
    };
  }, []);

  return (
    <ThemedWindowShell className="duplicate-fan-window-shell" kind="duplicate-fan-detection" theme={theme}>
      <DuplicateFanDetectionPanel
        bridge={bridge}
        locale={locale}
        theme={theme}
        initialContext={initialContext}
        onClose={() => window.close()}
      />
    </ThemedWindowShell>
  );
}
