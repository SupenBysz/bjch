import {
  normalizeDesktopUiLocale,
  resolveDateTimeLocale,
  resolveDesktopUiBinaryValue,
  resolveDesktopUiLocalizedText
} from './i18n/locales';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Divider,
  Group,
  NumberInput,
  Select,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea
} from '@mantine/core';
import {
  IconChevronDown,
  IconChevronRight,
  IconCopy,
  IconHistory,
  IconPlayerPlay,
  IconRefresh,
  IconSearch,
  IconTicket,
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
  DesktopDuplicateFanWorkbenchSnapshotV1,
  DesktopValidContactAccountBindingListResponseV1,
  DesktopValidContactAddedContactListRequestV1,
  DesktopValidContactAddedContactListResponseV1,
  DesktopValidContactAddedContactV1,
  DesktopValidContactBindableTicketListRequestV1,
  DesktopValidContactBindableTicketListResponseV1,
  DesktopValidContactBindableTicketV1,
  DesktopValidContactTicketStatsTreeResponseV1,
  DesktopValidContactPlatformV1,
  DesktopValidContactPlatformAccountCandidateListRequestV1,
  DesktopValidContactPlatformAccountCandidateListResponseV1,
  DesktopValidContactPlatformAccountCandidateV1,
  DesktopValidContactBindSelectedPlatformAccountRequestV1,
  DesktopValidContactDeleteAccountBindingRequestV1,
  DesktopValidContactPatchAccountBindingRequestV1,
  DesktopValidContactPatchAccountBindingSnapshotRequestV1,
  DesktopValidContactAccountBindingV1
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
type WorkbenchTab = 'current' | 'history' | 'tickets';
type CurrentFilter = 'all' | DesktopDuplicateFanWorkbenchItemStatusV1;
type TicketPlatformFilter = 'all' | DesktopValidContactPlatformV1;
type TicketLifecycleFilter = 'realtime' | 'history';

const VALID_CONTACT_PLATFORMS: DesktopValidContactPlatformV1[] = ['whatsapp', 'telegram'];
const VALID_CONTACT_PLATFORM_ICONS: Record<DesktopValidContactPlatformV1, string> = {
  whatsapp: new URL('./assets/platform-icons/figma/whatsapp.png', import.meta.url).href,
  telegram: new URL('./assets/platform-icons/figma/telegram.png', import.meta.url).href
};
const ticketPlatformComboboxProps = {
  ...themedComboboxProps,
  withinPortal: true,
  position: 'bottom-end',
  middlewares: { flip: false, shift: true },
  zIndex: 10000
} as const;

type TicketStatsTreeLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: DesktopValidContactTicketStatsTreeResponseV1 }
  | { status: 'error'; message: string };

interface ValidContactRuntimeContactsSyncResult {
  ok: boolean;
  status: string;
  contactCount: number;
  uploadedCount: number;
  accounts: Array<{
    platform: DesktopValidContactPlatformV1;
    accountId: string;
    currentAccountDisplayName?: string;
    currentAccountUid?: string;
    currentAccountPhone?: string;
    contactCount: number;
    uploadedCount: number;
  }>;
  errorCode?: string;
  message?: string;
}

type ValidContactRuntimeAccount = ValidContactRuntimeContactsSyncResult['accounts'][number];
type ValidContactRuntimeAccountList = ValidContactRuntimeContactsSyncResult['accounts'];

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
  listBindableValidContactTickets?(
    args: DesktopValidContactBindableTicketListRequestV1
  ): Promise<DesktopValidContactBindableTicketListResponseV1>;
  syncValidContactRuntimeContacts?(args?: {
    platform?: DesktopValidContactPlatformV1 | 'all';
    accountId?: string;
  }): Promise<ValidContactRuntimeContactsSyncResult>;
  listValidContactPlatformAccountCandidates?(
    args: DesktopValidContactPlatformAccountCandidateListRequestV1
  ): Promise<DesktopValidContactPlatformAccountCandidateListResponseV1>;
  getValidContactTicketStatsTree?(args: { ticketId: string }): Promise<DesktopValidContactTicketStatsTreeResponseV1>;
  listValidContactAddedContacts?(
    args: DesktopValidContactAddedContactListRequestV1
  ): Promise<DesktopValidContactAddedContactListResponseV1>;
  bindSelectedValidContactPlatformAccountToTicket?(
    args: DesktopValidContactBindSelectedPlatformAccountRequestV1
  ): Promise<DesktopValidContactAccountBindingListResponseV1>;
  patchValidContactTicketAccountBinding?(
    args: DesktopValidContactPatchAccountBindingRequestV1
  ): Promise<DesktopValidContactAccountBindingV1>;
  patchValidContactTicketAccountBindingSnapshot?(
    args: DesktopValidContactPatchAccountBindingSnapshotRequestV1
  ): Promise<DesktopValidContactAccountBindingV1>;
  deleteValidContactTicketAccountBinding?(
    args: DesktopValidContactDeleteAccountBindingRequestV1
  ): Promise<{ deleted: boolean }>;
}

export interface DuplicateFanContextPayload {
  platform?: DesktopDuplicateFanPlatformV1 | null;
  instanceId?: string | null;
  accountDisplayName?: string | null;
  accountUid?: string | null;
  conversationId?: string | null;
  peerId?: string | null;
  username?: string | null;
  phone?: string | null;
  externalUid?: string | null;
  avatarUrl?: string | null;
}

export interface DuplicateFanDetectionPanelProps {
  bridge?: DuplicateFanDetectionBridgeApi;
  locale: Locale;
  theme: DesktopWindowTheme;
  initialContext?: DuplicateFanContextPayload | null;
  initialTab?: WorkbenchTab;
  entryMode?: 'all' | 'duplicate' | 'tickets';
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

function isValidContactPlatform(value: unknown): value is DesktopValidContactPlatformV1 {
  return value === 'whatsapp' || value === 'telegram';
}

function validContactPlatformName(platform: DesktopValidContactPlatformV1) {
  return platform === 'telegram' ? 'Telegram' : 'WhatsApp';
}

function renderValidContactPlatformIcon(platform: DesktopValidContactPlatformV1) {
  const label = validContactPlatformName(platform);
  return (
    <span className="duplicate-fan-ticket-platform-icon" title={label} aria-label={label}>
      <img src={VALID_CONTACT_PLATFORM_ICONS[platform]} alt={label} />
    </span>
  );
}

function ticketPlatformFilterName(platform: TicketPlatformFilter, locale: Locale) {
  if (platform === 'all') {
    return duplicateFanText(locale, 'all');
  }
  return validContactPlatformName(platform);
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
        'my': 'စမ်းသပ်ခံရဖို့',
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
        'my': 'ထောက်လှမ်းမှုအောက်တွင်',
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
        'my': 'အလေးမထားသောအမှုန့်',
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
        'my': 'အမှုန့်',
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
        'my': 'မမှန်ပါ။',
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
        'my': 'ကျရှုံး',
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
        'my': 'ပြီးသွားပြီ',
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
        'my': 'တစ်စိတ်တစ်ပိုင်း ရှုံးနိမ့်ခြင်း။',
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
        'my': 'ပြတ်တောက်သည်။',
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
        'my': 'ဖုန်းနံပါတ်',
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
        'my': 'မေးလ်',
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
        'my': 'ပလပ်ဖောင်း ID',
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
        'my': 'အသုံးပြုသူအမည်',
'es-ES': 'Username',
    'pt-BR': 'Username'
  }
};

type DuplicateFanLocalizedText = Parameters<typeof resolveDesktopUiLocalizedText>[1];
type DuplicateFanTextKey =
  | 'title'
  | 'headerLead'
  | 'workbenchLead'
  | 'current'
  | 'history'
  | 'tickets'
  | 'ticket.realtime'
  | 'ticket.history'
  | 'contact'
  | 'platformId'
  | 'all'
  | 'noPending'
  | 'authRequired'
  | 'actionFailed'
  | 'workbenchUnavailable'
  | 'importUnavailable'
  | 'selectPlatform'
  | 'imported'
  | 'detectionComplete'
  | 'confirmClear'
  | 'currentCleared'
  | 'confirmDeleteHistory'
  | 'confirmReplaceCurrent'
  | 'restored'
  | 'nothingToCopy'
  | 'copyFailed'
  | 'copiedCurrent'
  | 'copiedClean'
  | 'copiedDuplicate'
  | 'copy'
  | 'importData'
  | 'run'
  | 'clear'
  | 'stat.current'
  | 'stat.clean'
  | 'stat.duplicate'
  | 'stat.pending'
  | 'status.local'
  | 'empty.currentTitle'
  | 'empty.currentLead'
  | 'copyRows'
  | 'table.input'
  | 'table.type'
  | 'table.platform'
  | 'table.status'
  | 'table.hits'
  | 'table.checked'
  | 'table.action'
  | 'ticket.account'
  | 'ticket.salesperson'
  | 'ticket.refresh'
  | 'ticket.syncingContacts'
  | 'ticket.syncContactsFailed'
  | 'ticket.bind'
  | 'ticket.bound'
  | 'ticket.binding'
  | 'ticket.platform'
  | 'ticket.unsupported'
  | 'ticket.accountRequired'
  | 'ticket.accountNotOnline'
  | 'ticket.accountAmbiguous'
  | 'ticket.teamUnresolved'
  | 'ticket.teamTreeUnavailable'
  | 'ticket.loadFailed'
  | 'ticket.bindFailed'
  | 'ticket.bindSuccess'
  | 'ticket.emptyTitle'
  | 'ticket.emptyLead'
  | 'ticket.historyEmptyTitle'
  | 'ticket.historyEmptyLead'
  | 'ticket.no'
  | 'ticket.name'
  | 'ticket.status'
  | 'ticket.ownerTeam'
  | 'ticket.expiresAt'
  | 'ticket.validCount'
  | 'ticket.addStats'
  | 'ticket.expandStats'
  | 'ticket.collapseStats'
  | 'ticket.statsLoading'
  | 'ticket.statsFailed'
  | 'ticket.noAccounts'
  | 'ticket.visit'
  | 'ticket.click'
  | 'ticket.added'
  | 'ticket.valid'
  | 'ticket.invalid'
  | 'ticket.addedDetails'
  | 'ticket.addedDetailsFailed'
  | 'ticket.customer'
  | 'ticket.contactIdentity'
  | 'ticket.foundAt'
  | 'ticket.invalidReason'
  | 'ticket.bindingStatus'
  | 'ticket.addStatus'
  | 'ticket.addEnabled'
  | 'ticket.addDisabled'
  | 'ticket.enableAdd'
  | 'ticket.disableAdd'
  | 'ticket.enableAddSuccess'
  | 'ticket.disableAddSuccess'
  | 'ticket.patchBindingFailed'
  | 'ticket.unbind'
  | 'ticket.confirmUnbind'
  | 'ticket.unbindSuccess'
  | 'ticket.unbindFailed'
  | 'ticket.unbindBlockedByAdded'
  | 'ticket.selectAccount'
  | 'ticket.selectAccountLead'
  | 'ticket.accountCandidateLoadFailed'
  | 'ticket.accountListEmpty'
  | 'ticket.confirmBind'
  | 'ticket.select'
  | 'ticket.targetCount'
  | 'ticket.targetCountLead'
  | 'ticket.targetUnlimited'
  | 'ticket.targetReached'
  | 'ticket.saveTarget'
  | 'ticket.targetSaveSuccess'
  | 'ticket.targetSaveFailed'
  | 'ticket.snapshotBuilding'
  | 'ticket.snapshotReady'
  | 'ticket.snapshotFailed'
  | 'ticket.snapshotBuildingTip'
  | 'ticket.snapshotReadyTip'
  | 'ticket.snapshotFailedTip'
  | 'ticket.online'
  | 'ticket.offline'
  | 'ticket.unknown'
  | 'ticket.unavailable'
  | 'ticket.notBindable'
  | 'ticket.accountIdentifierMissing'
  | 'ticket.noBindableAccount'
  | 'ticket.teamNotAllowed'
  | 'ticket.alreadyBound'
  | 'ticket.receivingConflict'
  | 'ticket.weakIdentity'
  | 'delete'
  | 'empty.historyTitle'
  | 'empty.historyLead'
  | 'table.time'
  | 'table.mode'
  | 'table.total'
  | 'table.clean'
  | 'table.duplicate'
  | 'table.failed'
  | 'detail'
  | 'historyDetail'
  | 'copyClean'
  | 'copyDuplicate'
  | 'appendCurrent'
  | 'replaceCurrent'
  | 'importTitle'
  | 'detectionType'
  | 'selectPlatformPlaceholder'
  | 'importPlaceholder'
  | 'stat.total'
  | 'stat.valid'
  | 'stat.ignored'
  | 'limitText'
  | 'invalidExcluded'
  | 'cancel'
  | 'replaceImport'
  | 'appendImport';

const DUPLICATE_FAN_TEXT: Record<DuplicateFanTextKey, DuplicateFanLocalizedText> = {
  title: {
    'zh-CN': '重粉检测',
    'en-US': 'Duplicate fan detection',
    'zh-TW': '重粉檢測',
    'ja-JP': '重複顧客チェック',
    'ko-KR': '중복 고객 검사',
    'th-TH': 'ตรวจลูกค้าซ้ำ',
    'vi-VN': 'Kiểm tra khách trùng',
    'id-ID': 'Deteksi pelanggan duplikat',
        'my': 'လေးလံသောအမှုန့်ကိုရှာဖွေတွေ့ရှိ',
'es-ES': 'Detección de duplicados',
    'pt-BR': 'Detecção de duplicados'
  },
  headerLead: {
    'zh-CN': '导入待检测数据，按列表查看检测状态和历史批次。',
    'en-US': 'Import identifiers, then review status and history in lists.',
    'zh-TW': '匯入待檢測資料，按列表查看狀態和歷史批次。',
    'ja-JP': '識別子を取り込み、状態と履歴を一覧で確認します。',
    'ko-KR': '식별자를 가져와 목록에서 상태와 이력을 확인합니다.',
    'th-TH': 'นำเข้าข้อมูลแล้วดูสถานะและประวัติเป็นรายการ',
    'vi-VN': 'Nhập dữ liệu rồi xem trạng thái và lịch sử theo danh sách.',
    'id-ID': 'Impor identitas lalu tinjau status dan riwayat dalam daftar.',
        'my': 'စမ်းသပ်မည့် ဒေတာကို တင်သွင်းပြီး စာရင်းတစ်ခုတွင် စမ်းသပ်မှု အခြေအနေနှင့် သမိုင်းဆိုင်ရာ အတွဲများကို ကြည့်ရှုပါ။',
'es-ES': 'Importa identificadores y revisa estado e historial en listas.',
    'pt-BR': 'Importe identificadores e veja status e histórico em listas.'
  },
  workbenchLead: {
    'zh-CN': '批量导入联系方式，按列表完成检测和历史追溯。',
    'en-US': 'Import contacts in batches, then review results and history.',
    'zh-TW': '批量匯入聯絡方式，按列表完成檢測和歷史追溯。',
    'ja-JP': '連絡先を一括取り込みし、結果と履歴を確認します。',
    'ko-KR': '연락처를 일괄 가져와 결과와 이력을 확인합니다.',
    'th-TH': 'นำเข้ารายชื่อเป็นชุด แล้วดูผลและประวัติ',
    'vi-VN': 'Nhập liên hệ theo lô rồi xem kết quả và lịch sử.',
    'id-ID': 'Impor kontak massal lalu tinjau hasil dan riwayat.',
        'my': 'အဆက်အသွယ်အချက်အလက်ကို အစုလိုက်အစီအစဥ်ဖြင့် တင်သွင်းပြီး စာရင်းအလိုက် ရှာဖွေတွေ့ရှိမှုနှင့် မှတ်တမ်းခြေရာခံခြင်းတို့ကို ပြီးမြောက်စေသည်။',
'es-ES': 'Importa contactos por lote y revisa resultados e historial.',
    'pt-BR': 'Importe contatos em lote e veja resultados e histórico.'
  },
  current: {
    'zh-CN': '当前检测',
    'en-US': 'Current',
    'zh-TW': '目前檢測',
    'ja-JP': '現在',
    'ko-KR': '현재',
    'th-TH': 'ปัจจุบัน',
    'vi-VN': 'Hiện tại',
    'id-ID': 'Saat ini',
        'my': 'လက်ရှိထောက်လှမ်းမှု',
'es-ES': 'Actual',
    'pt-BR': 'Atual'
  },
  history: {
    'zh-CN': '历史检测',
    'en-US': 'History',
    'zh-TW': '歷史檢測',
    'ja-JP': '履歴',
    'ko-KR': '이력',
    'th-TH': 'ประวัติ',
    'vi-VN': 'Lịch sử',
    'id-ID': 'Riwayat',
        'my': 'သမိုင်းထောက်လှမ်း',
'es-ES': 'Historial',
    'pt-BR': 'Histórico'
  },
  tickets: { 'zh-CN': '加粉工单', 'en-US': 'Contact tickets',
    'my': 'ဖုံဖုံလုပ်ရတာ',
 },
  'ticket.realtime': { 'zh-CN': '实时工单', 'en-US': 'Live tickets',
    'my': 'လက်ရှိအလုပ်အမိန့်',
 },
  'ticket.history': { 'zh-CN': '历史工单', 'en-US': 'History tickets',
    'my': 'သမိုင်းအလုပ်အမိန့်',
 },
  contact: {
    'zh-CN': '联系方式',
    'en-US': 'Contact',
    'zh-TW': '聯絡方式',
    'ja-JP': '連絡先',
    'ko-KR': '연락처',
    'th-TH': 'ข้อมูลติดต่อ',
    'vi-VN': 'Liên hệ',
    'id-ID': 'Kontak',
        'my': 'ဆက်သွယ်ရန်အချက်အလက်များ',
'es-ES': 'Contacto',
    'pt-BR': 'Contato'
  },
  platformId: {
    'zh-CN': '平台 ID',
    'en-US': 'Platform ID',
    'zh-TW': '平台 ID',
    'ja-JP': 'プラットフォーム ID',
    'ko-KR': '플랫폼 ID',
    'th-TH': 'ID แพลตฟอร์ม',
    'vi-VN': 'ID nền tảng',
    'id-ID': 'ID platform',
        'my': 'ပလပ်ဖောင်း ID',
'es-ES': 'ID de plataforma',
    'pt-BR': 'ID da plataforma'
  },
  all: {
    'zh-CN': '全部',
    'en-US': 'All',
    'zh-TW': '全部',
    'ja-JP': 'すべて',
    'ko-KR': '전체',
    'th-TH': 'ทั้งหมด',
    'vi-VN': 'Tất cả',
    'id-ID': 'Semua',
        'my': 'အားလုံး',
'es-ES': 'Todo',
    'pt-BR': 'Todos'
  },
  noPending: {
    'zh-CN': '没有待检测数据',
    'en-US': 'No pending items',
    'zh-TW': '沒有待檢測資料',
    'ja-JP': '未確認データがありません',
    'ko-KR': '검사 대기 데이터가 없습니다',
    'th-TH': 'ไม่มีรายการรอตรวจ',
    'vi-VN': 'Không có mục chờ kiểm tra',
    'id-ID': 'Tidak ada item menunggu',
        'my': 'စမ်းသပ်ရန်ဒေတာမရှိပါ။',
'es-ES': 'No hay elementos pendientes',
    'pt-BR': 'Nenhum item pendente'
  },
  authRequired: {
    'zh-CN': '当前登录态不可用，请重新登录后再试',
    'en-US': 'Sign in again first',
    'zh-TW': '目前登入狀態不可用，請重新登入後再試',
    'ja-JP': '再ログインしてからお試しください',
    'ko-KR': '다시 로그인한 후 시도하세요',
    'th-TH': 'กรุณาเข้าสู่ระบบใหม่ก่อน',
    'vi-VN': 'Vui lòng đăng nhập lại trước',
    'id-ID': 'Masuk ulang terlebih dahulu',
        'my': 'လက်ရှိ အကောင့်ဝင်ခြင်း အခြေအနေကို မရရှိနိုင်ပါ၊ ကျေးဇူးပြု၍ ထပ်မံဝင်ရောက်ပြီး ထပ်စမ်းကြည့်ပါ။',
'es-ES': 'Inicia sesión de nuevo primero',
    'pt-BR': 'Entre novamente primeiro'
  },
  actionFailed: {
    'zh-CN': '操作失败，请稍后重试',
    'en-US': 'Action failed. Try again later.',
    'zh-TW': '操作失敗，請稍後重試',
    'ja-JP': '操作に失敗しました。後でもう一度お試しください。',
    'ko-KR': '작업에 실패했습니다. 잠시 후 다시 시도하세요.',
    'th-TH': 'ดำเนินการไม่สำเร็จ โปรดลองใหม่ภายหลัง',
    'vi-VN': 'Thao tác thất bại. Vui lòng thử lại sau.',
    'id-ID': 'Aksi gagal. Coba lagi nanti.',
        'my': 'လုပ်ဆောင်ချက် မအောင်မြင်ပါ၊ ကျေးဇူးပြု၍ နောက်မှ ထပ်ကြိုးစားပါ။',
'es-ES': 'La acción falló. Inténtalo más tarde.',
    'pt-BR': 'A ação falhou. Tente novamente depois.'
  },
  workbenchUnavailable: {
    'zh-CN': '当前客户端未接入重粉检测工作台。',
    'en-US': 'Duplicate-fan workbench is unavailable.',
    'zh-TW': '目前客戶端未接入重粉檢測工作台。',
    'ja-JP': '重複チェック機能は利用できません。',
    'ko-KR': '중복 고객 검사 작업대를 사용할 수 없습니다.',
    'th-TH': 'ยังไม่สามารถใช้หน้าตรวจลูกค้าซ้ำได้',
    'vi-VN': 'Bàn làm việc kiểm tra khách trùng chưa khả dụng.',
    'id-ID': 'Workbench deteksi duplikat belum tersedia.',
        'my': 'ကလိုင်းယင့်သည် လောလောဆယ်တွင် လေးလံသော အမှုန့်များကို ထောက်လှမ်းခြင်း အလုပ်ခုံတန်းလျားသို့ ချိတ်ဆက်မထားပါ။',
'es-ES': 'El panel de duplicados no está disponible.',
    'pt-BR': 'A área de duplicados não está disponível.'
  },
  importUnavailable: {
    'zh-CN': '导入能力不可用',
    'en-US': 'Import is unavailable',
    'zh-TW': '匯入能力不可用',
    'ja-JP': 'インポートは利用できません',
    'ko-KR': '가져오기를 사용할 수 없습니다',
    'th-TH': 'ไม่สามารถนำเข้าได้',
    'vi-VN': 'Không thể nhập',
    'id-ID': 'Impor tidak tersedia',
        'my': 'တင်သွင်းနိုင်မှု မရနိုင်ပါ။',
'es-ES': 'Importación no disponible',
    'pt-BR': 'Importação indisponível'
  },
  selectPlatform: {
    'zh-CN': '请选择平台',
    'en-US': 'Select a platform first',
    'zh-TW': '請選擇平台',
    'ja-JP': '平台を選択してください',
    'ko-KR': '플랫폼을 선택하세요',
    'th-TH': 'เลือกแพลตฟอร์มก่อน',
    'vi-VN': 'Chọn nền tảng trước',
    'id-ID': 'Pilih platform terlebih dahulu',
        'my': 'ပလက်ဖောင်းတစ်ခုကို ရွေးပါ။',
'es-ES': 'Selecciona una plataforma',
    'pt-BR': 'Selecione uma plataforma'
  },
  imported: {
    'zh-CN': '已导入',
    'en-US': 'Imported',
    'zh-TW': '已匯入',
    'ja-JP': 'インポート済み',
    'ko-KR': '가져왔습니다',
    'th-TH': 'นำเข้าแล้ว',
    'vi-VN': 'Đã nhập',
    'id-ID': 'Diimpor',
        'my': 'တင်သွင်းသည်။',
'es-ES': 'Importado',
    'pt-BR': 'Importado'
  },
  detectionComplete: {
    'zh-CN': '检测完成',
    'en-US': 'Detection complete',
    'zh-TW': '檢測完成',
    'ja-JP': '確認完了',
    'ko-KR': '검사 완료',
    'th-TH': 'ตรวจเสร็จแล้ว',
    'vi-VN': 'Đã kiểm tra xong',
    'id-ID': 'Deteksi selesai',
        'my': 'စမ်းသပ်မှုပြီးပါပြီ။',
'es-ES': 'Detección completada',
    'pt-BR': 'Detecção concluída'
  },
  confirmClear: {
    'zh-CN': '确定清空当前检测数据？历史记录不会删除。',
    'en-US': 'Clear current items? History will not be deleted.',
    'zh-TW': '確定清空目前檢測資料？歷史記錄不會刪除。',
    'ja-JP': '現在のデータを消去しますか？履歴は削除されません。',
    'ko-KR': '현재 검사 데이터를 비울까요? 이력은 삭제되지 않습니다.',
    'th-TH': 'ล้างข้อมูลปัจจุบันหรือไม่ ประวัติจะไม่ถูกลบ',
    'vi-VN': 'Xóa dữ liệu hiện tại? Lịch sử sẽ không bị xóa.',
    'id-ID': 'Hapus item saat ini? Riwayat tidak akan dihapus.',
        'my': 'လက်ရှိ ထောက်လှမ်းမှုဒေတာကို ရှင်းလင်းလိုသည်မှာ သေချာပါသလား။ သမိုင်းကို ဖျက်မည်မဟုတ်ပါ။',
'es-ES': '¿Borrar elementos actuales? El historial no se eliminará.',
    'pt-BR': 'Limpar itens atuais? O histórico não será excluído.'
  },
  currentCleared: {
    'zh-CN': '已清空当前检测',
    'en-US': 'Current items cleared',
    'zh-TW': '已清空目前檢測',
    'ja-JP': '現在のデータを消去しました',
    'ko-KR': '현재 항목을 비웠습니다',
    'th-TH': 'ล้างรายการปัจจุบันแล้ว',
    'vi-VN': 'Đã xóa mục hiện tại',
    'id-ID': 'Item saat ini dibersihkan',
        'my': 'လက်ရှိ ထောက်လှမ်းမှုကို ရှင်းလင်းထားသည်။',
'es-ES': 'Elementos actuales borrados',
    'pt-BR': 'Itens atuais limpos'
  },
  confirmDeleteHistory: {
    'zh-CN': '确定删除这条历史检测？',
    'en-US': 'Delete this history batch?',
    'zh-TW': '確定刪除這條歷史檢測？',
    'ja-JP': 'この履歴を削除しますか？',
    'ko-KR': '이 이력 배치를 삭제할까요?',
    'th-TH': 'ลบประวัติชุดนี้หรือไม่',
    'vi-VN': 'Xóa lô lịch sử này?',
    'id-ID': 'Hapus batch riwayat ini?',
        'my': 'ဤသမိုင်းကြောင်း ထောက်လှမ်းမှုကို ဖျက်လိုသည်မှာ သေချာပါသလား။',
'es-ES': '¿Eliminar este lote del historial?',
    'pt-BR': 'Excluir este lote do histórico?'
  },
  confirmReplaceCurrent: {
    'zh-CN': '覆盖会清空当前检测数据，确定继续？',
    'en-US': 'Replace current items?',
    'zh-TW': '覆蓋會清空目前檢測資料，確定繼續？',
    'ja-JP': '現在のデータを置き換えますか？',
    'ko-KR': '현재 항목을 대체할까요?',
    'th-TH': 'แทนที่รายการปัจจุบันหรือไม่',
    'vi-VN': 'Thay thế mục hiện tại?',
    'id-ID': 'Ganti item saat ini?',
        'my': 'Overwrite လုပ်ခြင်းသည် လက်ရှိ ထောက်လှမ်းမှုဒေတာကို ရှင်းပေးလိမ့်မည်။ ရှေ့ဆက်လိုသည်မှာ သေချာပါသလား။',
'es-ES': '¿Reemplazar elementos actuales?',
    'pt-BR': 'Substituir itens atuais?'
  },
  restored: {
    'zh-CN': '已恢复到当前检测',
    'en-US': 'Restored to current items',
    'zh-TW': '已恢復到目前檢測',
    'ja-JP': '現在の一覧に復元しました',
    'ko-KR': '현재 항목으로 복원했습니다',
    'th-TH': 'กู้คืนไปยังรายการปัจจุบันแล้ว',
    'vi-VN': 'Đã khôi phục vào mục hiện tại',
    'id-ID': 'Dipulihkan ke item saat ini',
        'my': 'လက်ရှိ သိရှိခြင်းသို့ ပြန်ပြောင်းထားသည်။',
'es-ES': 'Restaurado a los elementos actuales',
    'pt-BR': 'Restaurado para itens atuais'
  },
  nothingToCopy: {
    'zh-CN': '暂无可复制内容',
    'en-US': 'Nothing to copy',
    'zh-TW': '暫無可複製內容',
    'ja-JP': 'コピーする内容がありません',
    'ko-KR': '복사할 내용이 없습니다',
    'th-TH': 'ไม่มีเนื้อหาให้คัดลอก',
    'vi-VN': 'Không có nội dung để sao chép',
    'id-ID': 'Tidak ada yang disalin',
        'my': 'ကူးယူရန်အကြောင်းအရာမရှိသေးပါ။',
'es-ES': 'Nada para copiar',
    'pt-BR': 'Nada para copiar'
  },
  copyFailed: {
    'zh-CN': '复制失败，请手动复制',
    'en-US': 'Copy failed. Copy manually instead.',
    'zh-TW': '複製失敗，請手動複製',
    'ja-JP': 'コピーに失敗しました。手動でコピーしてください。',
    'ko-KR': '복사에 실패했습니다. 수동으로 복사하세요.',
    'th-TH': 'คัดลอกไม่สำเร็จ โปรดคัดลอกเอง',
    'vi-VN': 'Sao chép thất bại. Vui lòng sao chép thủ công.',
    'id-ID': 'Gagal menyalin. Salin manual.',
        'my': 'ကူးယူခြင်း မအောင်မြင်ပါ၊ ကျေးဇူးပြု၍ ကိုယ်တိုင်ကူးယူပါ။',
'es-ES': 'No se pudo copiar. Copia manualmente.',
    'pt-BR': 'Falha ao copiar. Copie manualmente.'
  },
  copiedCurrent: {
    'zh-CN': '已复制当前列表',
    'en-US': 'Current rows copied',
    'zh-TW': '已複製目前列表',
    'ja-JP': '現在の一覧をコピーしました',
    'ko-KR': '현재 목록을 복사했습니다',
    'th-TH': 'คัดลอกรายการปัจจุบันแล้ว',
    'vi-VN': 'Đã sao chép danh sách hiện tại',
    'id-ID': 'Baris saat ini disalin',
        'my': 'လက်ရှိစာရင်းကို ကူးယူထားသည်။',
'es-ES': 'Filas actuales copiadas',
    'pt-BR': 'Linhas atuais copiadas'
  },
  copiedClean: {
    'zh-CN': '已复制无重粉',
    'en-US': 'Clean rows copied',
    'zh-TW': '已複製無重粉',
    'ja-JP': '重複なしをコピーしました',
    'ko-KR': '중복 없음 목록을 복사했습니다',
    'th-TH': 'คัดลอกรายการไม่ซ้ำแล้ว',
    'vi-VN': 'Đã sao chép mục không trùng',
    'id-ID': 'Baris bersih disalin',
        'my': 'လေးလံသောအမှုန့်မပါဘဲကူးယူ',
'es-ES': 'Filas sin duplicado copiadas',
    'pt-BR': 'Linhas sem duplicidade copiadas'
  },
  copiedDuplicate: {
    'zh-CN': '已复制重粉',
    'en-US': 'Duplicate rows copied',
    'zh-TW': '已複製重粉',
    'ja-JP': '重複一覧をコピーしました',
    'ko-KR': '중복 목록을 복사했습니다',
    'th-TH': 'คัดลอกรายการซ้ำแล้ว',
    'vi-VN': 'Đã sao chép mục trùng',
    'id-ID': 'Baris duplikat disalin',
        'my': 'ကူးယူသည်။',
'es-ES': 'Filas duplicadas copiadas',
    'pt-BR': 'Linhas duplicadas copiadas'
  },
  copy: { 'zh-CN': '复制', 'en-US': 'Copy', 'zh-TW': '複製', 'ja-JP': 'コピー', 'ko-KR': '복사', 'th-TH': 'คัดลอก', 'vi-VN': 'Sao chép', 'id-ID': 'Salin',   'my': 'ကော်ပီ',
'es-ES': 'Copiar', 'pt-BR': 'Copiar' },
  importData: { 'zh-CN': '导入数据', 'en-US': 'Import', 'zh-TW': '匯入資料', 'ja-JP': 'インポート', 'ko-KR': '가져오기', 'th-TH': 'นำเข้า', 'vi-VN': 'Nhập', 'id-ID': 'Impor',   'my': 'ဒေတာတင်သွင်းပါ။',
'es-ES': 'Importar', 'pt-BR': 'Importar' },
  run: { 'zh-CN': '开始检测', 'en-US': 'Run', 'zh-TW': '開始檢測', 'ja-JP': '開始', 'ko-KR': '검사 시작', 'th-TH': 'เริ่มตรวจ', 'vi-VN': 'Chạy', 'id-ID': 'Jalankan',   'my': 'စတင်စမ်းသပ်ပါ။',
'es-ES': 'Ejecutar', 'pt-BR': 'Executar' },
  clear: { 'zh-CN': '清空', 'en-US': 'Clear', 'zh-TW': '清空', 'ja-JP': 'クリア', 'ko-KR': '비우기', 'th-TH': 'ล้าง', 'vi-VN': 'Xóa', 'id-ID': 'Bersihkan',   'my': 'ရှင်းပါတယ်။',
'es-ES': 'Borrar', 'pt-BR': 'Limpar' },
  'stat.current': { 'zh-CN': '当前 {count}', 'en-US': 'Current {count}', 'zh-TW': '目前 {count}', 'ja-JP': '現在 {count}', 'ko-KR': '현재 {count}', 'th-TH': 'ปัจจุบัน {count}', 'vi-VN': 'Hiện tại {count}', 'id-ID': 'Saat ini {count}',   'my': 'လက်ရှိ {count}',
'es-ES': 'Actual {count}', 'pt-BR': 'Atual {count}' },
  'stat.clean': { 'zh-CN': '无重粉 {count}', 'en-US': 'Clean {count}', 'zh-TW': '無重粉 {count}', 'ja-JP': '重複なし {count}', 'ko-KR': '중복 없음 {count}', 'th-TH': 'ไม่ซ้ำ {count}', 'vi-VN': 'Không trùng {count}', 'id-ID': 'Bersih {count}',   'my': 'အလေးချိန်မဲ့အမှုန့် {count}',
'es-ES': 'Sin duplicado {count}', 'pt-BR': 'Sem duplicidade {count}' },
  'stat.duplicate': { 'zh-CN': '重粉 {count}', 'en-US': 'Duplicate {count}', 'zh-TW': '重粉 {count}', 'ja-JP': '重複 {count}', 'ko-KR': '중복 {count}', 'th-TH': 'ซ้ำ {count}', 'vi-VN': 'Trùng {count}', 'id-ID': 'Duplikat {count}',   'my': 'အမှုန့် {count}',
'es-ES': 'Duplicado {count}', 'pt-BR': 'Duplicado {count}' },
  'stat.pending': { 'zh-CN': '待处理 {count}', 'en-US': 'Pending {count}', 'zh-TW': '待處理 {count}', 'ja-JP': '待機 {count}', 'ko-KR': '대기 {count}', 'th-TH': 'รอ {count}', 'vi-VN': 'Chờ {count}', 'id-ID': 'Menunggu {count}',   'my': '{count} ကို ဆိုင်းငံ့ထားသည်။',
'es-ES': 'Pendiente {count}', 'pt-BR': 'Pendente {count}' },
  'status.local': {
    'zh-CN': '当前草稿和历史检测会保存在本机。',
    'en-US': 'Current draft and history are saved locally.',
    'zh-TW': '目前草稿和歷史檢測會保存在本機。',
    'ja-JP': '現在の下書きと履歴はこの端末に保存されます。',
    'ko-KR': '현재 초안과 이력은 이 기기에 저장됩니다.',
    'th-TH': 'ฉบับร่างและประวัติจะเก็บไว้ในเครื่องนี้',
    'vi-VN': 'Bản nháp và lịch sử hiện tại được lưu cục bộ.',
    'id-ID': 'Draf dan riwayat saat ini disimpan lokal.',
        'my': 'လက်ရှိမူကြမ်းများနှင့် သမိုင်းစစ်ဆေးမှုများကို ပြည်တွင်း၌ သိမ်းဆည်းထားသည်။',
'es-ES': 'El borrador y el historial se guardan localmente.',
    'pt-BR': 'Rascunho e histórico são salvos localmente.'
  },
  'empty.currentTitle': { 'zh-CN': '暂无当前检测数据', 'en-US': 'No current items', 'zh-TW': '暫無目前檢測資料', 'ja-JP': '現在のデータはありません', 'ko-KR': '현재 항목이 없습니다', 'th-TH': 'ไม่มีรายการปัจจุบัน', 'vi-VN': 'Chưa có mục hiện tại', 'id-ID': 'Belum ada item',   'my': 'လက်ရှိရှာဖွေတွေ့ရှိမှုဒေတာမရှိပါ။',
'es-ES': 'Sin elementos actuales', 'pt-BR': 'Sem itens atuais' },
  'empty.currentLead': { 'zh-CN': '点击导入数据开始批量检测。', 'en-US': 'Import data to start batch detection.', 'zh-TW': '點擊匯入資料開始批量檢測。', 'ja-JP': 'データを取り込んで一括確認を開始します。', 'ko-KR': '데이터를 가져와 일괄 검사를 시작하세요.', 'th-TH': 'นำเข้าข้อมูลเพื่อเริ่มตรวจเป็นชุด', 'vi-VN': 'Nhập dữ liệu để bắt đầu kiểm tra theo lô.', 'id-ID': 'Impor data untuk mulai deteksi massal.',   'my': 'အစုလိုက်စမ်းသပ်ခြင်းစတင်ရန် ဒေတာတင်သွင်းရန် ကိုနှိပ်ပါ။',
'es-ES': 'Importa datos para iniciar la detección por lote.', 'pt-BR': 'Importe dados para iniciar a detecção em lote.' },
  copyRows: { 'zh-CN': '复制列表', 'en-US': 'Copy rows', 'zh-TW': '複製列表', 'ja-JP': '一覧をコピー', 'ko-KR': '목록 복사', 'th-TH': 'คัดลอกรายการ', 'vi-VN': 'Sao chép dòng', 'id-ID': 'Salin baris',   'my': 'စာရင်းကို ကူးယူပါ။',
'es-ES': 'Copiar filas', 'pt-BR': 'Copiar linhas' },
  'table.input': { 'zh-CN': '输入内容', 'en-US': 'Input', 'zh-TW': '輸入內容', 'ja-JP': '入力', 'ko-KR': '입력', 'th-TH': 'ข้อมูล', 'vi-VN': 'Đầu vào', 'id-ID': 'Input',   'my': 'အကြောင်းအရာကို ထည့်သွင်းပါ။',
'es-ES': 'Entrada', 'pt-BR': 'Entrada' },
  'table.type': { 'zh-CN': '类型', 'en-US': 'Type', 'zh-TW': '類型', 'ja-JP': '種類', 'ko-KR': '유형', 'th-TH': 'ประเภท', 'vi-VN': 'Loại', 'id-ID': 'Tipe',   'my': 'အမျိုးအစား',
'es-ES': 'Tipo', 'pt-BR': 'Tipo' },
  'table.platform': { 'zh-CN': '平台', 'en-US': 'Platform', 'zh-TW': '平台', 'ja-JP': '平台', 'ko-KR': '플랫폼', 'th-TH': 'แพลตฟอร์ม', 'vi-VN': 'Nền tảng', 'id-ID': 'Platform',   'my': 'ပလက်ဖောင်း',
'es-ES': 'Plataforma', 'pt-BR': 'Plataforma' },
  'table.status': { 'zh-CN': '状态', 'en-US': 'Status', 'zh-TW': '狀態', 'ja-JP': '状態', 'ko-KR': '상태', 'th-TH': 'สถานะ', 'vi-VN': 'Trạng thái', 'id-ID': 'Status',   'my': 'ပြည်နယ်',
'es-ES': 'Estado', 'pt-BR': 'Status' },
  'table.hits': { 'zh-CN': '命中', 'en-US': 'Hits', 'zh-TW': '命中', 'ja-JP': '一致', 'ko-KR': '일치', 'th-TH': 'ตรงกัน', 'vi-VN': 'Trúng', 'id-ID': 'Hit',   'my': 'ရိုက်တယ်။',
'es-ES': 'Coincidencias', 'pt-BR': 'Acertos' },
  'table.checked': { 'zh-CN': '检测时间', 'en-US': 'Checked', 'zh-TW': '檢測時間', 'ja-JP': '確認日時', 'ko-KR': '검사 시간', 'th-TH': 'เวลาตรวจ', 'vi-VN': 'Đã kiểm tra', 'id-ID': 'Dicek',   'my': 'ထောက်လှမ်းချိန်',
'es-ES': 'Comprobado', 'pt-BR': 'Verificado' },
  'table.action': { 'zh-CN': '操作', 'en-US': 'Action', 'zh-TW': '操作', 'ja-JP': '操作', 'ko-KR': '작업', 'th-TH': 'การทำงาน', 'vi-VN': 'Thao tác', 'id-ID': 'Aksi',   'my': 'လည်ပတ်',
'es-ES': 'Acción', 'pt-BR': 'Ação' },

  'ticket.account': { 'zh-CN': '账号', 'en-US': 'Account',
    'my': 'အကောင့်',
 },
  'ticket.salesperson': { 'zh-CN': '所属业务员', 'en-US': 'Salesperson',
    'my': 'တာဝန်ခံဝန်ထမ်း',
 },
  'ticket.refresh': { 'zh-CN': '刷新', 'en-US': 'Refresh',
    'my': 'ပြန်လည်ဆန်းသစ်ပါ။',
 },
  'ticket.syncingContacts': { 'zh-CN': '同步中', 'en-US': 'Syncing',
    'my': 'စင့်ခ်လုပ်နေသည်',
 },
  'ticket.syncContactsFailed': { 'zh-CN': '客户列表同步失败，请刷新重试。', 'en-US': 'Failed to sync contacts. Refresh and try again.',
    'my': 'အဆက်အသွယ်စာရင်း စင့်ခ်မအောင်မြင်ပါ။ ပြန်လည်ဆန်းသစ်ပြီး ထပ်စမ်းပါ။',
 },
  'ticket.bind': { 'zh-CN': '绑定', 'en-US': 'Bind',
    'my': 'ချည်နှောင်ခြင်း။',
 },
  'ticket.bound': { 'zh-CN': '已绑定', 'en-US': 'Bound',
    'my': 'ချည်နှောင်',
 },
  'ticket.binding': { 'zh-CN': '绑定中', 'en-US': 'Binding',
    'my': 'စည်းနှောင်ခြင်း။',
 },
  'ticket.platform': { 'zh-CN': '工单平台', 'en-US': 'Ticket platform',
    'my': 'အလုပ်အမိန့် ပလက်ဖောင်း',
 },
  'ticket.unsupported': { 'zh-CN': '当前平台暂不支持加粉工单。', 'en-US': 'Contact tickets are not supported on the current platform.',
    'my': 'လက်ရှိပလက်ဖောင်းတွင် အလုပ်အမိန့်များကို မပံ့ပိုးသေးပါ။',
 },
  'ticket.accountRequired': { 'zh-CN': '请选择要绑定的在线社交账号。', 'en-US': 'Select an online social account to bind.',
    'my': 'ချည်နှောင်မည့် အွန်လိုင်း လူမှုအကောင့်ကို ရွေးချယ်ပါ။',
 },
  'ticket.accountNotOnline': { 'zh-CN': '当前设备没有检测到该账号在线，请先登录对应社交账号。', 'en-US': 'This device did not detect that account online. Sign in to the social account first.',
    'my': 'ဤစက်တွင် အကောင့်အွန်လိုင်းဖြစ်နေသည်ကို မတွေ့ပါ။ လူမှုအကောင့်ကို ဦးစွာဝင်ပါ။',
 },
  'ticket.accountAmbiguous': { 'zh-CN': '当前账号匹配到多条记录，请先完成账号同步。', 'en-US': 'Current account matches multiple records. Sync it first.',
    'my': 'လက်ရှိအကောင့်သည် မှတ်တမ်းများစွာနှင့် ကိုက်ညီပါသည်။ ကျေးဇူးပြု၍ အကောင့်စင့်ခ်လုပ်ခြင်းကို ဦးစွာ အပြီးသတ်ပါ။',
 },
  'ticket.teamUnresolved': { 'zh-CN': '当前社交账号未同步团队归属，请刷新账号状态或联系管理员。', 'en-US': 'Current social account team ownership is not synced. Refresh the account status or contact an administrator.',
    'my': 'လက်ရှိအကောင့်သည် အဆက်အသွယ်ရယူရေးအဖွဲ့ထဲတွင် မပါဝင်သေးပါ။',
 },
  'ticket.teamTreeUnavailable': { 'zh-CN': '组织团队信息暂不可用，请稍后重试或联系管理员。', 'en-US': 'Organization team information is temporarily unavailable.',
    'my': 'အဖွဲ့အစည်းအဖွဲ့အချက်အလက်ကို ယာယီမရနိုင်ပါ။',
 },
  'ticket.loadFailed': { 'zh-CN': '加粉工单加载失败，请稍后重试。', 'en-US': 'Failed to load contact tickets.',
    'my': 'အမှုန့်လုပ်ငန်းအမှာစာ တင်ခြင်း မအောင်မြင်ပါ၊ ကျေးဇူးပြု၍ နောက်မှ ထပ်ကြိုးစားပါ။',
 },
  'ticket.bindFailed': { 'zh-CN': '绑定失败，请稍后重试。', 'en-US': 'Failed to bind ticket.',
    'my': 'ချိတ်ဆက်မှု မအောင်မြင်ပါ၊ ကျေးဇူးပြု၍ နောက်မှ ထပ်စမ်းကြည့်ပါ။',
 },
  'ticket.bindSuccess': { 'zh-CN': '已绑定所选社交账号', 'en-US': 'Selected social account bound.',
    'my': 'ရွေးချယ်ထားသော လူမှုအကောင့်ကို ချည်နှောင်ထားသည်။',
 },
  'ticket.emptyTitle': { 'zh-CN': '暂无可绑定工单', 'en-US': 'No bindable tickets',
    'my': 'လောလောဆယ်တွင် စည်းရန် အမိန့်မရှိပါ။',
 },
  'ticket.emptyLead': { 'zh-CN': '默认展示所有平台可绑定、未过期的工单。', 'en-US': 'All unexpired bindable tickets are shown by default.',
    'my': 'မူလအားဖြင့် ပလက်ဖောင်းအားလုံး၏ ချည်နှောင်နိုင်သော သက်တမ်းမကုန်သေးသည့် အလုပ်အမှာစာများကို ပြသထားသည်။',
 },
  'ticket.historyEmptyTitle': { 'zh-CN': '暂无历史工单', 'en-US': 'No history tickets',
    'my': 'သမိုင်းအလုပ်အမိန့် မရှိပါ',
 },
  'ticket.historyEmptyLead': { 'zh-CN': '显示已结束、已取消或已过期的工单，仅用于查看历史统计。', 'en-US': 'Closed, cancelled, or expired tickets are shown for history stats only.',
    'my': 'ပြီးဆုံး၊ ပယ်ဖျက် သို့မဟုတ် သက်တမ်းကုန်သော အလုပ်အမိန့်များကို သမိုင်းစာရင်းအတွက်သာ ပြသသည်။',
 },
  'ticket.no': { 'zh-CN': '工单号', 'en-US': 'Ticket no.',
    'my': 'အလုပ်အမိန့်နံပါတ်',
 },
  'ticket.name': { 'zh-CN': '工单', 'en-US': 'Ticket',
    'my': 'အလုပ်အမိန့်',
 },
  'ticket.status': { 'zh-CN': '状态', 'en-US': 'Status',
    'my': 'ပြည်နယ်',
 },
  'ticket.ownerTeam': { 'zh-CN': '所属团队', 'en-US': 'Team',
    'my': 'အဖွဲ',
 },
  'ticket.expiresAt': { 'zh-CN': '有效期', 'en-US': 'Expires',
    'my': 'သက်တမ်းကာလ',
 },
  'ticket.validCount': { 'zh-CN': '有效数', 'en-US': 'Valid',
    'my': 'သိသိသာသာနံပါတ်',
 },
  'ticket.bindingStatus': { 'zh-CN': '绑定状态', 'en-US': 'Binding',
    'my': 'စည်းနှောင်မှုအခြေအနေ',
 },
  'ticket.addStatus': { 'zh-CN': '加粉状态', 'en-US': 'Add status',
    'my': 'ထည့်သွင်းမှု အခြေအနေ',
 },
  'ticket.addEnabled': { 'zh-CN': '启用中', 'en-US': 'Enabled',
    'my': 'ဖွင့်ထားသည်',
 },
  'ticket.addDisabled': { 'zh-CN': '已暂停', 'en-US': 'Paused',
    'my': 'ပိတ်ထားသည်',
 },
  'ticket.enableAdd': { 'zh-CN': '启用', 'en-US': 'Enable',
    'my': 'ဖွင့်ရန်',
 },
  'ticket.disableAdd': { 'zh-CN': '暂停', 'en-US': 'Pause',
    'my': 'ပိတ်ရန်',
 },
  'ticket.enableAddSuccess': { 'zh-CN': '已启用加粉', 'en-US': 'Add account enabled',
    'my': 'ထည့်သွင်းမှု ဖွင့်ပြီး',
 },
  'ticket.disableAddSuccess': { 'zh-CN': '已暂停加粉', 'en-US': 'Add account paused',
    'my': 'ထည့်သွင်းမှု ပိတ်ပြီး',
 },
  'ticket.patchBindingFailed': { 'zh-CN': '加粉状态更新失败', 'en-US': 'Failed to update add status',
    'my': 'ထည့်သွင်းမှု အခြေအနေ ပြင်မရပါ',
 },
  'ticket.unbind': { 'zh-CN': '解绑', 'en-US': 'Unbind',
    'my': 'ချိတ်ဆက်မှုဖြုတ်ရန်',
 },
  'ticket.confirmUnbind': { 'zh-CN': '确认解绑该账号？', 'en-US': 'Unbind this account?',
    'my': 'ဤအကောင့်ချိတ်ဆက်မှုကို ဖြုတ်မည်လား။',
 },
  'ticket.unbindSuccess': { 'zh-CN': '已解绑账号', 'en-US': 'Account unbound',
    'my': 'အကောင့်ချိတ်ဆက်မှု ဖြုတ်ပြီး',
 },
  'ticket.unbindFailed': { 'zh-CN': '解绑失败', 'en-US': 'Failed to unbind',
    'my': 'ချိတ်ဆက်မှုဖြုတ်မရပါ',
 },
  'ticket.unbindBlockedByAdded': { 'zh-CN': '已有新增粉，不能解绑', 'en-US': 'Cannot unbind after new contacts were added',
    'my': 'အသစ်ထည့်ထားသောအဆက်အသွယ်ရှိသဖြင့် ဖြုတ်၍မရပါ',
 },
  'ticket.addStats': { 'zh-CN': '加粉情况', 'en-US': 'Add stats',
    'my': 'ထည့်သွင်းမှုအခြေအနေ',
 },
  'ticket.expandStats': { 'zh-CN': '展开', 'en-US': 'Expand',
    'my': 'ဖြန့်ကြည့်ရန်',
 },
  'ticket.collapseStats': { 'zh-CN': '收起', 'en-US': 'Collapse',
    'my': 'ခေါက်ရန်',
 },
  'ticket.statsLoading': { 'zh-CN': '正在加载加粉情况...', 'en-US': 'Loading add stats...',
    'my': 'ထည့်သွင်းမှုအခြေအနေ တင်နေသည်...',
 },
  'ticket.statsFailed': { 'zh-CN': '加粉情况加载失败', 'en-US': 'Failed to load add stats',
    'my': 'ထည့်သွင်းမှုအခြေအနေ တင်မရပါ',
 },
  'ticket.noAccounts': { 'zh-CN': '暂无绑定账号', 'en-US': 'No bound accounts',
    'my': 'ချိတ်ထားသော အကောင့်မရှိပါ',
 },
  'ticket.visit': { 'zh-CN': '访问', 'en-US': 'Visits',
    'my': 'ဝင်ရောက်မှု',
 },
  'ticket.click': { 'zh-CN': '点击', 'en-US': 'Clicks',
    'my': 'နှိပ်ခြင်း',
 },
  'ticket.added': { 'zh-CN': '新增', 'en-US': 'Added',
    'my': 'အသစ်ထည့်ခြင်း',
 },
  'ticket.valid': { 'zh-CN': '有效', 'en-US': 'Valid',
    'my': 'မှန်ကန်သည်',
 },
  'ticket.invalid': { 'zh-CN': '无效', 'en-US': 'Invalid',
    'my': 'မမှန်ကန်ပါ',
 },
  'ticket.addedDetails': { 'zh-CN': '新增明细', 'en-US': 'Added contacts',
    'my': 'အသစ်ထည့်ထားသော အသေးစိတ်',
 },
  'ticket.addedDetailsFailed': { 'zh-CN': '新增明细加载失败', 'en-US': 'Failed to load added contacts',
    'my': 'အသစ်ထည့်ထားသော အသေးစိတ် တင်မရပါ',
 },
  'ticket.customer': { 'zh-CN': '客户', 'en-US': 'Customer',
    'my': 'ဖောက်သည်',
 },
  'ticket.contactIdentity': { 'zh-CN': '社交标识', 'en-US': 'Social ID',
    'my': 'လူမှုအမှတ်အသား',
 },
  'ticket.foundAt': { 'zh-CN': '发现时间', 'en-US': 'Found at',
    'my': 'တွေ့ရှိချိန်',
 },
  'ticket.invalidReason': { 'zh-CN': '无效原因', 'en-US': 'Invalid reason',
    'my': 'မမှန်ကန်ရသည့်အကြောင်း',
 },
  'ticket.selectAccount': { 'zh-CN': '选择在线账号', 'en-US': 'Select online account',
    'my': 'အွန်လိုင်းအကောင့်တစ်ခုရွေးချယ်ပါ။',
 },
  'ticket.selectAccountLead': { 'zh-CN': '选择要绑定到该工单的在线 {platform} 账号。', 'en-US': 'Choose an online {platform} account to bind to this ticket.',
    'my': 'လက်မှတ်နှင့်ချိတ်ဆက်ရန် အွန်လိုင်း {platform} အကောင့်ကို ရွေးပါ။',
 },
  'ticket.accountCandidateLoadFailed': { 'zh-CN': '在线账号加载失败，请刷新重试。', 'en-US': 'Failed to load online accounts.',
    'my': 'အွန်လိုင်းအကောင့်ဖွင့်ခြင်း မအောင်မြင်ပါ၊ ကျေးဇူးပြု၍ ပြန်လည်စတင်ပြီး ထပ်စမ်းကြည့်ပါ။',
 },
  'ticket.accountListEmpty': { 'zh-CN': '暂无可绑定的在线账号。', 'en-US': 'No online account is available.',
    'my': 'လောလောဆယ်တွင် ချိတ်ရန်အွန်လိုင်းအကောင့်မရှိပါ။',
 },
  'ticket.confirmBind': { 'zh-CN': '确认绑定', 'en-US': 'Bind account',
    'my': 'စည်းနှောင်မှုကို အတည်ပြုပါ။',
 },
  'ticket.snapshotBuilding': { 'zh-CN': '正在建立快照...', 'en-US': 'Building snapshot...',
    'my': 'လက်ရှိအခြေအနေ မှတ်တမ်းတင်နေသည်...',
 },
  'ticket.snapshotReady': { 'zh-CN': '快照已建立', 'en-US': 'Snapshot ready',
    'my': 'မှတ်တမ်းတင်ပြီးပါပြီ',
 },
  'ticket.snapshotFailed': { 'zh-CN': '快照建立失败', 'en-US': 'Snapshot failed',
    'my': 'မှတ်တမ်းတင်ခြင်း မအောင်မြင်ပါ',
 },
  'ticket.snapshotBuildingTip': { 'zh-CN': '正在记录当前账号好友状态。完成后才会开始加粉统计，避免历史好友被误计为新增。', 'en-US': 'Current friends are being recorded. Counting starts after this is complete, so old friends are not counted as new.',
    'my': 'လက်ရှိအကောင့်၏ မိတ်ဆွေစာရင်းကို မှတ်တမ်းတင်နေသည်။ ပြီးမှသာ အသစ်ထည့်သွင်းမှုစာရင်းကို စတင်တွက်ချက်မည်။',
 },
  'ticket.snapshotReadyTip': { 'zh-CN': '快照已建立，后续新增好友将计入工单统计。', 'en-US': 'Snapshot is ready. New friends added later will be counted for this ticket.',
    'my': 'မှတ်တမ်းတင်ပြီးပါပြီ။ နောက်ပိုင်းထည့်သည့် မိတ်ဆွေများကို လက်မှတ်စာရင်းထဲတွက်ပါမည်။',
 },
  'ticket.snapshotFailedTip': { 'zh-CN': '快照建立失败，当前账号暂不会参与加粉统计。请重试。', 'en-US': 'Snapshot failed. This account will not be counted for now. Please retry.',
    'my': 'မှတ်တမ်းတင်ခြင်း မအောင်မြင်ပါ။ ဤအကောင့်ကို ယာယီစာရင်းမတွက်ပါ။ ထပ်စမ်းကြည့်ပါ။',
 },
  'ticket.targetCount': { 'zh-CN': '目标额度', 'en-US': 'Target',
    'my': 'ပန်းတိုင်အရေအတွက်',
 },
  'ticket.targetCountLead': { 'zh-CN': '按有效粉统计，不填则不限。', 'en-US': 'Counted by valid contacts. Leave empty for unlimited.',
    'my': 'မှန်ကန်သောအဆက်အသွယ်အရေအတွက်ဖြင့်တွက်ချက်သည်။ မဖြည့်ပါက ကန့်သတ်မရှိပါ။',
 },
  'ticket.targetUnlimited': { 'zh-CN': '不限目标', 'en-US': 'Unlimited',
    'my': 'ကန့်သတ်မရှိ',
 },
  'ticket.targetReached': { 'zh-CN': '已达标', 'en-US': 'Reached',
    'my': 'ပန်းတိုင်ရောက်ပြီး',
 },
  'ticket.saveTarget': { 'zh-CN': '保存', 'en-US': 'Save',
    'my': 'သိမ်းဆည်းပါ။',
 },
  'ticket.targetSaveSuccess': { 'zh-CN': '目标额度已更新', 'en-US': 'Target updated',
    'my': 'ပန်းတိုင်အရေအတွက် အပ်ဒိတ်ပြီး',
 },
  'ticket.targetSaveFailed': { 'zh-CN': '目标额度保存失败', 'en-US': 'Failed to save target',
    'my': 'ပန်းတိုင်အရေအတွက် သိမ်းမရပါ',
 },
  'ticket.select': { 'zh-CN': '选择', 'en-US': 'Select',
    'my': 'ရွေးချယ်ပါ။',
 },
  'ticket.online': { 'zh-CN': '在线', 'en-US': 'Online',
    'my': 'အွန်လိုင်း',
 },
  'ticket.offline': { 'zh-CN': '离线', 'en-US': 'Offline',
    'my': 'အော့ဖ်လိုင်း',
 },
  'ticket.unknown': { 'zh-CN': '未知', 'en-US': 'Unknown',
    'my': 'မသိ',
 },
  'ticket.unavailable': { 'zh-CN': '不可用', 'en-US': 'Unavailable',
    'my': 'မရရှိနိုင်ပါ',
 },
  'ticket.notBindable': { 'zh-CN': '不可绑定', 'en-US': 'Not bindable',
    'my': 'ချိတ်ဆက်၍မရပါ',
 },
  'ticket.accountIdentifierMissing': { 'zh-CN': '未获取到账号信息', 'en-US': 'Account info unavailable',
    'my': 'အကောင့်အချက်အလက် မရရှိပါ',
 },
  'ticket.noBindableAccount': { 'zh-CN': '当前在线账号暂不可绑定', 'en-US': 'No current online account can be bound',
    'my': 'လက်ရှိအွန်လိုင်းအကောင့်ကို ချိတ်ဆက်၍မရသေးပါ',
 },
  'ticket.teamNotAllowed': { 'zh-CN': '不在工单团队范围', 'en-US': 'Outside ticket team scope',
    'my': 'လက်မှတ်အဖွဲ့၏ နယ်ပယ်အတွင်းတွင် မရှိပါ။',
 },
  'ticket.alreadyBound': { 'zh-CN': '已绑定当前工单', 'en-US': 'Already bound to this ticket',
    'my': 'ဤအလုပ်အမိန့်နှင့် ချည်နှောင်ထားပြီးဖြစ်သည်။',
 },
  'ticket.receivingConflict': { 'zh-CN': '已用于其它进行中的工单', 'en-US': 'Used by another active ticket',
    'my': 'အခြားလုပ်ဆောင်ဆဲ အလုပ်အမိန့်တွင် အသုံးပြုနေသည်။',
 },
  'ticket.weakIdentity': { 'zh-CN': '账号信息未确认', 'en-US': 'Account identity unverified',
    'my': 'အကောင့်အချက်အလက် မအတည်ပြုရသေးပါ',
 },
  delete: { 'zh-CN': '删除', 'en-US': 'Delete', 'zh-TW': '刪除', 'ja-JP': '削除', 'ko-KR': '삭제', 'th-TH': 'ลบ', 'vi-VN': 'Xóa', 'id-ID': 'Hapus',   'my': 'ဖျက်ပါ။',
'es-ES': 'Eliminar', 'pt-BR': 'Excluir' },
  'empty.historyTitle': { 'zh-CN': '暂无历史检测', 'en-US': 'No history', 'zh-TW': '暫無歷史檢測', 'ja-JP': '履歴はありません', 'ko-KR': '이력이 없습니다', 'th-TH': 'ไม่มีประวัติ', 'vi-VN': 'Chưa có lịch sử', 'id-ID': 'Belum ada riwayat',   'my': 'မှတ်တမ်းကို ဖော်ထုတ်နိုင်ခြင်းမရှိသေးပါ။',
'es-ES': 'Sin historial', 'pt-BR': 'Sem histórico' },
  'empty.historyLead': { 'zh-CN': '开始检测后会自动保存历史批次。', 'en-US': 'Detection batches are saved after runs.', 'zh-TW': '開始檢測後會自動保存歷史批次。', 'ja-JP': '実行後に履歴が自動保存されます。', 'ko-KR': '검사 후 이력 배치가 자동 저장됩니다.', 'th-TH': 'ระบบจะบันทึกประวัติหลังตรวจ', 'vi-VN': 'Các lô sẽ được lưu sau khi chạy.', 'id-ID': 'Batch disimpan setelah dijalankan.',   'my': 'စမ်းသပ်မှုစတင်ပြီးနောက် သမိုင်းဝင်အတွဲများကို အလိုအလျောက် သိမ်းဆည်းပါမည်။',
'es-ES': 'Los lotes se guardan después de ejecutar.', 'pt-BR': 'Lotes são salvos após a execução.' },
  'table.time': { 'zh-CN': '检测时间', 'en-US': 'Time', 'zh-TW': '檢測時間', 'ja-JP': '日時', 'ko-KR': '시간', 'th-TH': 'เวลา', 'vi-VN': 'Thời gian', 'id-ID': 'Waktu',   'my': 'ထောက်လှမ်းချိန်',
'es-ES': 'Hora', 'pt-BR': 'Hora' },
  'table.mode': { 'zh-CN': '类型', 'en-US': 'Mode', 'zh-TW': '類型', 'ja-JP': 'モード', 'ko-KR': '모드', 'th-TH': 'โหมด', 'vi-VN': 'Chế độ', 'id-ID': 'Mode',   'my': 'အမျိုးအစား',
'es-ES': 'Modo', 'pt-BR': 'Modo' },
  'table.total': { 'zh-CN': '总数', 'en-US': 'Total', 'zh-TW': '總數', 'ja-JP': '合計', 'ko-KR': '전체', 'th-TH': 'รวม', 'vi-VN': 'Tổng', 'id-ID': 'Total',   'my': 'စုစုပေါင်း',
'es-ES': 'Total', 'pt-BR': 'Total' },
  'table.clean': DUPLICATE_FAN_STATUS_LABELS.clean,
  'table.duplicate': DUPLICATE_FAN_STATUS_LABELS.duplicate,
  'table.failed': DUPLICATE_FAN_STATUS_LABELS.failed,
  detail: { 'zh-CN': '详情', 'en-US': 'Detail', 'zh-TW': '詳情', 'ja-JP': '詳細', 'ko-KR': '상세', 'th-TH': 'รายละเอียด', 'vi-VN': 'Chi tiết', 'id-ID': 'Detail',   'my': 'အသေးစိတ်',
'es-ES': 'Detalle', 'pt-BR': 'Detalhe' },
  historyDetail: { 'zh-CN': '历史详情', 'en-US': 'History detail', 'zh-TW': '歷史詳情', 'ja-JP': '履歴詳細', 'ko-KR': '이력 상세', 'th-TH': 'รายละเอียดประวัติ', 'vi-VN': 'Chi tiết lịch sử', 'id-ID': 'Detail riwayat',   'my': 'သမိုင်းဆိုင်ရာအသေးစိတ်အချက်အလက်များ',
'es-ES': 'Detalle del historial', 'pt-BR': 'Detalhe do histórico' },
  copyClean: { 'zh-CN': '复制无重粉', 'en-US': 'Copy clean', 'zh-TW': '複製無重粉', 'ja-JP': '重複なしをコピー', 'ko-KR': '중복 없음 복사', 'th-TH': 'คัดลอกไม่ซ้ำ', 'vi-VN': 'Sao chép không trùng', 'id-ID': 'Salin bersih',   'my': 'အလေးမထားသောအမှုန့်ကိုကူးပါ။',
'es-ES': 'Copiar sin duplicado', 'pt-BR': 'Copiar sem duplicidade' },
  copyDuplicate: { 'zh-CN': '复制重粉', 'en-US': 'Copy duplicate', 'zh-TW': '複製重粉', 'ja-JP': '重複をコピー', 'ko-KR': '중복 복사', 'th-TH': 'คัดลอกซ้ำ', 'vi-VN': 'Sao chép trùng', 'id-ID': 'Salin duplikat',   'my': 'လေးလံသောအမှုန့်ကိုကော်ပီ',
'es-ES': 'Copiar duplicados', 'pt-BR': 'Copiar duplicados' },
  appendCurrent: { 'zh-CN': '追加到当前', 'en-US': 'Append', 'zh-TW': '追加到目前', 'ja-JP': '追加', 'ko-KR': '추가', 'th-TH': 'เพิ่ม', 'vi-VN': 'Thêm', 'id-ID': 'Tambahkan',   'my': 'လက်ရှိကို ပေါင်းထည့်ပါ။',
'es-ES': 'Añadir', 'pt-BR': 'Adicionar' },
  replaceCurrent: { 'zh-CN': '覆盖当前', 'en-US': 'Replace', 'zh-TW': '覆蓋目前', 'ja-JP': '置換', 'ko-KR': '대체', 'th-TH': 'แทนที่', 'vi-VN': 'Thay thế', 'id-ID': 'Ganti',   'my': 'လက်ရှိကို overwrite လုပ်ပါ။',
'es-ES': 'Reemplazar', 'pt-BR': 'Substituir' },
  importTitle: { 'zh-CN': '导入待检测数据', 'en-US': 'Import data', 'zh-TW': '匯入待檢測資料', 'ja-JP': 'データをインポート', 'ko-KR': '데이터 가져오기', 'th-TH': 'นำเข้าข้อมูล', 'vi-VN': 'Nhập dữ liệu', 'id-ID': 'Impor data',   'my': 'ရှာဖွေတွေ့ရှိရန် ဒေတာတင်သွင်းပါ။',
'es-ES': 'Importar datos', 'pt-BR': 'Importar dados' },
  detectionType: { 'zh-CN': '检测类型', 'en-US': 'Type', 'zh-TW': '檢測類型', 'ja-JP': '確認タイプ', 'ko-KR': '검사 유형', 'th-TH': 'ประเภทตรวจ', 'vi-VN': 'Loại kiểm tra', 'id-ID': 'Tipe deteksi',   'my': 'ထောက်လှမ်းမှုအမျိုးအစား',
'es-ES': 'Tipo', 'pt-BR': 'Tipo' },
  selectPlatformPlaceholder: { 'zh-CN': '选择平台', 'en-US': 'Select platform', 'zh-TW': '選擇平台', 'ja-JP': '平台を選択', 'ko-KR': '플랫폼 선택', 'th-TH': 'เลือกแพลตฟอร์ม', 'vi-VN': 'Chọn nền tảng', 'id-ID': 'Pilih platform',   'my': 'ပလပ်ဖောင်းကို ရွေးပါ။',
'es-ES': 'Seleccionar plataforma', 'pt-BR': 'Selecionar plataforma' },
  importPlaceholder: { 'zh-CN': '一行一条，也支持逗号或分号分隔', 'en-US': 'One per line. Comma and semicolon separators also work.', 'zh-TW': '一行一條，也支援逗號或分號分隔', 'ja-JP': '1 行 1 件。カンマやセミコロン区切りも可。', 'ko-KR': '한 줄에 하나씩. 쉼표와 세미콜론도 지원합니다.', 'th-TH': 'บรรทัดละหนึ่งรายการ หรือคั่นด้วยจุลภาค/อัฒภาค', 'vi-VN': 'Mỗi dòng một mục, có thể dùng dấu phẩy hoặc chấm phẩy.', 'id-ID': 'Satu per baris. Koma dan titik koma juga bisa.',   'my': 'တစ်ကြောင်းလျှင် တစ်ခု၊ ကော်မာ သို့မဟုတ် semicolon ခွဲခြားမှုကိုလည်း ပံ့ပိုးပေးသည်။',
'es-ES': 'Uno por línea. También admite comas o punto y coma.', 'pt-BR': 'Um por linha. Vírgulas e ponto e vírgula também funcionam.' },
  'stat.total': { 'zh-CN': '总数 {count}', 'en-US': 'Total {count}', 'zh-TW': '總數 {count}', 'ja-JP': '合計 {count}', 'ko-KR': '전체 {count}', 'th-TH': 'รวม {count}', 'vi-VN': 'Tổng {count}', 'id-ID': 'Total {count}',   'my': 'စုစုပေါင်း {count}',
'es-ES': 'Total {count}', 'pt-BR': 'Total {count}' },
  'stat.valid': { 'zh-CN': '有效 {count}', 'en-US': 'Valid {count}', 'zh-TW': '有效 {count}', 'ja-JP': '有効 {count}', 'ko-KR': '유효 {count}', 'th-TH': 'ใช้ได้ {count}', 'vi-VN': 'Hợp lệ {count}', 'id-ID': 'Valid {count}',   'my': 'အကျုံးဝင်သော {count}',
'es-ES': 'Válidos {count}', 'pt-BR': 'Válidos {count}' },
  'stat.ignored': { 'zh-CN': '忽略 {count}', 'en-US': 'Ignored {count}', 'zh-TW': '忽略 {count}', 'ja-JP': '除外 {count}', 'ko-KR': '무시 {count}', 'th-TH': 'ละเว้น {count}', 'vi-VN': 'Bỏ qua {count}', 'id-ID': 'Diabaikan {count}',   'my': '{count} ကို လျစ်လျူရှုပါ။',
'es-ES': 'Ignorados {count}', 'pt-BR': 'Ignorados {count}' },
  limitText: { 'zh-CN': `单批最多 ${DUPLICATE_FAN_BATCH_LIMIT} 条有效输入。`, 'en-US': `Up to ${DUPLICATE_FAN_BATCH_LIMIT} valid inputs per batch.`, 'zh-TW': `單批最多 ${DUPLICATE_FAN_BATCH_LIMIT} 條有效輸入。`, 'ja-JP': `1 バッチ最大 ${DUPLICATE_FAN_BATCH_LIMIT} 件まで。`, 'ko-KR': `배치당 최대 ${DUPLICATE_FAN_BATCH_LIMIT}개의 유효 입력.`, 'th-TH': `สูงสุด ${DUPLICATE_FAN_BATCH_LIMIT} รายการต่อชุด`, 'vi-VN': `Tối đa ${DUPLICATE_FAN_BATCH_LIMIT} mục hợp lệ mỗi lô.`, 'id-ID': `Maksimal ${DUPLICATE_FAN_BATCH_LIMIT} input valid per batch.`, 'my': `တစ်ကြိမ်တွင် အများဆုံး ${DUPLICATE_FAN_BATCH_LIMIT} ခုသော မှန်ကန်သည့် ထည့်သွင်းမှုများ။`, 'es-ES': `Máximo ${DUPLICATE_FAN_BATCH_LIMIT} entradas válidas por lote.`, 'pt-BR': `Até ${DUPLICATE_FAN_BATCH_LIMIT} entradas válidas por lote.` },
  invalidExcluded: { 'zh-CN': '无效项不会进入当前检测列表。', 'en-US': 'Invalid items are excluded from the current list.', 'zh-TW': '無效項不會進入目前檢測列表。', 'ja-JP': '無効な項目は現在の一覧に入りません。', 'ko-KR': '유효하지 않은 항목은 현재 목록에서 제외됩니다.', 'th-TH': 'รายการไม่ถูกต้องจะไม่เข้าในรายการปัจจุบัน', 'vi-VN': 'Mục không hợp lệ sẽ bị loại khỏi danh sách hiện tại.', 'id-ID': 'Item tidak valid dikeluarkan dari daftar saat ini.',   'my': 'မမှန်ကန်သည့်အရာများကို လက်ရှိရှာဖွေတွေ့ရှိမှုစာရင်းထဲသို့ ထည့်သွင်းမည်မဟုတ်ပါ။',
'es-ES': 'Los elementos inválidos se excluyen de la lista actual.', 'pt-BR': 'Itens inválidos são excluídos da lista atual.' },
  cancel: { 'zh-CN': '取消', 'en-US': 'Cancel', 'zh-TW': '取消', 'ja-JP': 'キャンセル', 'ko-KR': '취소', 'th-TH': 'ยกเลิก', 'vi-VN': 'Hủy', 'id-ID': 'Batal',   'my': 'မလုပ်တော့',
'es-ES': 'Cancelar', 'pt-BR': 'Cancelar' },
  replaceImport: { 'zh-CN': '覆盖导入', 'en-US': 'Replace', 'zh-TW': '覆蓋匯入', 'ja-JP': '置換', 'ko-KR': '대체 가져오기', 'th-TH': 'แทนที่', 'vi-VN': 'Thay thế', 'id-ID': 'Ganti',   'my': 'တင်သွင်းမှုကို အစားထိုးပါ။',
'es-ES': 'Reemplazar', 'pt-BR': 'Substituir' },
  appendImport: { 'zh-CN': '追加导入', 'en-US': 'Append', 'zh-TW': '追加匯入', 'ja-JP': '追加', 'ko-KR': '추가 가져오기', 'th-TH': 'เพิ่ม', 'vi-VN': 'Thêm', 'id-ID': 'Tambahkan',   'my': 'တင်သွင်းမှုကို ထပ်ဖြည့်ပါ။',
'es-ES': 'Añadir', 'pt-BR': 'Adicionar' }
};

function duplicateFanText(locale: Locale, key: DuplicateFanTextKey, values?: Record<string, string | number>) {
  let text = resolveDesktopUiLocalizedText(locale, DUPLICATE_FAN_TEXT[key]);
  if (values) {
    for (const [name, value] of Object.entries(values)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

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


function resolveTicketErrorText(error: unknown, locale: Locale, fallbackKey: DuplicateFanTextKey = 'ticket.loadFailed') {
  const normalized = normalizeDesktopBridgeError(error);
  if (normalized.includes('valid_contact_account_not_synced') || normalized.includes('valid_contact_current_account_hint_required')) {
    return duplicateFanText(locale, 'ticket.accountRequired');
  }
  if (normalized.includes('valid_contact_account_not_online') || normalized.includes('runtime_contact_snapshot_target_not_found')) {
    return duplicateFanText(locale, 'ticket.accountNotOnline');
  }
  if (normalized.includes('valid_contact_account_ambiguous')) {
    return duplicateFanText(locale, 'ticket.accountAmbiguous');
  }
  if (normalized.includes('valid_contact_account_team_unresolved')) {
    return duplicateFanText(locale, 'ticket.teamUnresolved');
  }
  if (normalized.includes('valid_contact_team_tree_unavailable')) {
    return duplicateFanText(locale, 'ticket.teamTreeUnavailable');
  }
  if (normalized.includes('valid_contact_account_binding_occupied')) {
    return duplicateFanText(locale, 'ticket.receivingConflict');
  }
  if (normalized.includes('valid_contact_account_binding_has_add_success')) {
    return duplicateFanText(locale, 'ticket.unbindBlockedByAdded');
  }
  if (normalized.includes('valid_contact_whatsapp_only')) {
    return duplicateFanText(locale, 'ticket.unsupported');
  }
  return duplicateFanText(locale, fallbackKey);
}

function ticketAccountStatusLabel(status: DesktopValidContactPlatformAccountCandidateV1['onlineStatus'], locale: Locale) {
  if (status === 'online') {
    return duplicateFanText(locale, 'ticket.online');
  }
  if (status === 'offline') {
    return duplicateFanText(locale, 'ticket.offline');
  }
  return duplicateFanText(locale, 'ticket.unknown');
}

function ticketAccountStatusColor(status: DesktopValidContactPlatformAccountCandidateV1['onlineStatus']) {
  if (status === 'online') {
    return 'green';
  }
  if (status === 'offline') {
    return 'gray';
  }
  return 'yellow';
}

function isTicketCandidateWithinTicketScope(
  ticket: DesktopValidContactBindableTicketV1 | null,
  candidate: DesktopValidContactPlatformAccountCandidateV1
) {
  const effectiveTeamIds = ticket?.effectiveScope.effectiveTeamIds?.map((value) => value.trim()).filter(Boolean) ?? [];
  if (effectiveTeamIds.length === 0) {
    return true;
  }
  const candidateTeamId = candidate.teamId?.trim();
  return Boolean(candidateTeamId && effectiveTeamIds.includes(candidateTeamId));
}

function isTicketCandidateSelectableForTicket(
  ticket: DesktopValidContactBindableTicketV1 | null,
  candidate: DesktopValidContactPlatformAccountCandidateV1
) {
  if (candidate.platform === 'whatsapp' && !isCandidatePhoneHandleUsable(candidate)) {
    return false;
  }
  return candidate.addable
    && candidate.bindable !== false
    && candidate.onlineStatus === 'online'
    && isTicketCandidateWithinTicketScope(ticket, candidate);
}

function normalizeTicketAccountComparable(value: string | undefined) {
  return (value ?? '').trim().toLowerCase().replace(/^@+/, '').replace(/^\+/, '');
}

function normalizeTicketAccountDigits(value: string | undefined) {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits.length >= 5 ? digits : '';
}

function syncedAccountMatchesCandidate(
  synced: ValidContactRuntimeAccount,
  candidate: DesktopValidContactPlatformAccountCandidateV1
) {
  if (synced.platform !== candidate.platform) {
    return false;
  }
  const syncedAccountId = normalizeTicketAccountComparable(synced.accountId);
  const syncedUid = normalizeTicketAccountComparable(synced.currentAccountUid);
  const syncedPhone = normalizeTicketAccountDigits(synced.currentAccountPhone);
  const candidateUid = normalizeTicketAccountComparable(candidate.platformAccountUid);
  const candidateHandle = normalizeTicketAccountComparable(candidate.publicHandle);
  const candidatePhone = normalizeTicketAccountDigits(candidate.publicHandle);
  const ignoreUuidRuntimeIdentity = candidate.platform === 'whatsapp';
  const syncedAccountIdForMatch = ignoreUuidRuntimeIdentity && isUuidLikeAccountUid(synced.accountId)
    ? ''
    : syncedAccountId;
  const syncedUidForMatch = ignoreUuidRuntimeIdentity && isUuidLikeAccountUid(synced.currentAccountUid)
    ? ''
    : syncedUid;
  const candidateUidForMatch = ignoreUuidRuntimeIdentity && isUuidLikeAccountUid(candidate.platformAccountUid)
    ? ''
    : candidateUid;
  return Boolean(
    (syncedAccountIdForMatch && (syncedAccountIdForMatch === candidateUidForMatch || syncedAccountIdForMatch === candidateHandle)) ||
    (syncedUidForMatch && (syncedUidForMatch === candidateUidForMatch || syncedUidForMatch === candidateHandle)) ||
    (syncedPhone && syncedPhone === candidatePhone)
  );
}

function ticketRuntimeDisplayName(synced: ValidContactRuntimeAccount) {
  const displayName = trimString(synced.currentAccountDisplayName);
  if (!displayName) {
    return '';
  }
  if (isTicketDisplayNameIdentifierLike(displayName, [
    synced.accountId,
    synced.currentAccountUid,
    synced.currentAccountPhone
  ])) {
    return '';
  }
  return displayName;
}

function isTicketDisplayNameIdentifierLike(value: string | undefined, identifiers: Array<string | undefined>) {
  const normalized = trimString(value);
  if (!normalized) {
    return true;
  }
  if (isUuidLikeAccountUid(normalized)) {
    return true;
  }
  const comparable = normalizeTicketAccountComparable(normalized);
  const digits = normalizeTicketAccountDigits(normalized);
  return identifiers.some((identifier) => {
    const rawIdentifier = trimString(identifier);
    if (!rawIdentifier) {
      return false;
    }
    if (comparable && comparable === normalizeTicketAccountComparable(rawIdentifier)) {
      return true;
    }
    const identifierDigits = normalizeTicketAccountDigits(rawIdentifier);
    if (digits && identifierDigits && digits === identifierDigits) {
      return true;
    }
    return normalized.toLowerCase() === maskPhoneMiddleFour(rawIdentifier).toLowerCase();
  });
}

function shouldReplaceTicketAccountDisplayName(
  displayName: string | undefined,
  identifiers: Array<string | undefined>
) {
  return isTicketDisplayNameIdentifierLike(displayName, identifiers);
}

function decorateTicketCandidateWithRuntimeAccountName(
  candidate: DesktopValidContactPlatformAccountCandidateV1,
  runtimeAccounts: ValidContactRuntimeAccountList | null | undefined
) {
  const matched = runtimeAccounts?.find((account) => syncedAccountMatchesCandidate(account, candidate));
  const runtimeDisplayName = matched ? ticketRuntimeDisplayName(matched) : '';
  if (!runtimeDisplayName) {
    return candidate;
  }
  const identifiers = [
    candidate.platformAccountId,
    candidate.platformAccountUid,
    candidate.publicHandle
  ];
  const nextCandidate = shouldReplaceTicketAccountDisplayName(candidate.displayName, identifiers)
    ? { ...candidate, displayName: runtimeDisplayName }
    : candidate;
  if (
    nextCandidate.unavailableReason === 'receiving_conflict'
    && shouldReplaceTicketAccountDisplayName(nextCandidate.conflictEmployeeName, identifiers)
  ) {
    return { ...nextCandidate, conflictEmployeeName: runtimeDisplayName };
  }
  return nextCandidate;
}

function ticketCandidateUnavailableLabel(
  ticket: DesktopValidContactBindableTicketV1 | null,
  candidate: DesktopValidContactPlatformAccountCandidateV1,
  locale: Locale
) {
  if (!isTicketCandidateWithinTicketScope(ticket, candidate)) {
    return duplicateFanText(locale, 'ticket.teamNotAllowed');
  }
  if (candidate.unavailableReason === 'team_not_allowed') {
    return duplicateFanText(locale, 'ticket.teamNotAllowed');
  }
  if (candidate.unavailableReason === 'already_bound') {
    return duplicateFanText(locale, 'ticket.alreadyBound');
  }
  if (candidate.unavailableReason === 'receiving_conflict') {
    const conflictTicket = candidate.conflictTicketName || candidate.conflictTicketNo || candidate.conflictTicketId;
    const conflictOwner = candidate.conflictEmployeeName || candidate.conflictEmployeeId;
    const detail = [conflictTicket, conflictOwner].filter(Boolean).join(' / ');
    return detail
      ? `${duplicateFanText(locale, 'ticket.receivingConflict')}：${detail}`
      : duplicateFanText(locale, 'ticket.receivingConflict');
  }
  if (candidate.unavailableReason === 'weak_identity') {
    return duplicateFanText(locale, 'ticket.weakIdentity');
  }
  if (candidate.bindable === false || !candidate.addable) {
    return duplicateFanText(locale, 'ticket.unavailable');
  }
  if (candidate.onlineStatus !== 'online') {
    return ticketAccountStatusLabel(candidate.onlineStatus, locale);
  }
  return duplicateFanText(locale, 'ticket.unavailable');
}

function maskPhoneMiddleFour(value: string | undefined) {
  const raw = (value ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) {
    return raw;
  }
  const prefix = raw.startsWith('+') ? '+' : '';
  if (digits.length <= 4) {
    return `${prefix}${'*'.repeat(digits.length)}`;
  }
  const headLength = digits.length <= 8 ? Math.max(1, digits.length - 6) : Math.min(4, digits.length - 8);
  const tailLength = Math.min(4, digits.length - headLength - 1);
  const head = digits.slice(0, headLength);
  const tail = digits.slice(digits.length - tailLength);
  return `${prefix}${head}****${tail}`;
}

function displayCandidateHandle(candidate: DesktopValidContactPlatformAccountCandidateV1) {
  if (candidate.publicHandleType === 'phone' && !isCandidatePhoneHandleUsable(candidate)) {
    return '';
  }
  return displaySocialHandle(candidate.publicHandle, candidate.publicHandleType);
}

function normalizeCandidateDigits(value: string | undefined) {
  return (value ?? '').replace(/\D/g, '');
}

function isUuidLikeAccountUid(value: string | undefined) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test((value ?? '').trim());
}

function isCandidatePhoneHandleUsable(candidate: DesktopValidContactPlatformAccountCandidateV1) {
  if (isUuidLikeAccountUid(candidate.platformAccountUid)) {
    return false;
  }
  const handleDigits = normalizeCandidateDigits(candidate.publicHandle);
  if (handleDigits.length < 7 || handleDigits.length > 15) {
    return false;
  }
  return true;
}

function ticketCandidateAccountIdentifierLabel(candidate: DesktopValidContactPlatformAccountCandidateV1) {
  if (candidate.publicHandleType === 'username') {
    return displaySocialHandle(candidate.publicHandle, 'username');
  }
  if (candidate.publicHandleType === 'phone' && isCandidatePhoneHandleUsable(candidate)) {
    return candidate.publicHandle?.trim() || '';
  }
  const uid = candidate.platformAccountUid?.trim();
  if (uid && !isUuidLikeAccountUid(uid)) {
    const uidDigits = normalizeCandidateDigits(uid);
    if (uidDigits.length >= 7 && uidDigits.length <= 15) {
      return uid;
    }
    if (!uid.includes('@')) {
      return uid.startsWith('@') ? uid : `@${uid}`;
    }
  }
  return '';
}

function displaySocialHandle(handle: string | undefined, handleType: string | undefined) {
  const normalized = handle?.trim();
  if (!normalized) {
    return '';
  }
  if (handleType === 'phone') {
    return maskPhoneMiddleFour(normalized);
  }
  if (handleType === 'username' && !normalized.startsWith('@')) {
    return `@${normalized}`;
  }
  return normalized;
}

function ticketCandidatePrimaryLabel(candidate: DesktopValidContactPlatformAccountCandidateV1) {
  return candidate.displayName || displayCandidateHandle(candidate) || candidate.platformAccountUid || candidate.platformAccountId;
}

function ticketCandidateSecondaryLabel(candidate: DesktopValidContactPlatformAccountCandidateV1, locale: Locale) {
  return ticketCandidateAccountIdentifierLabel(candidate) || duplicateFanText(locale, 'ticket.accountIdentifierMissing');
}

function ticketCandidateTeamLabel(candidate: DesktopValidContactPlatformAccountCandidateV1) {
  return candidate.teamName?.trim() || candidate.teamId?.trim() || '—';
}

type TicketStatsTreeAccount = NonNullable<DesktopValidContactTicketStatsTreeResponseV1['ticket']['accounts']>[number];

type AddedContactsModalContext = {
  title: string;
  ticketId: string;
  bindingId?: string;
  platformAccountId?: string;
  date?: string;
  page: number;
};

type AddedContactsLoadState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: DesktopValidContactAddedContactListResponseV1 }
  | { status: 'error'; message: string };

function syncedAccountMatchesTicketStatsTreeAccount(
  synced: ValidContactRuntimeAccount,
  account: TicketStatsTreeAccount
) {
  if (synced.platform !== account.platform) {
    return false;
  }
  const syncedAccountId = normalizeTicketAccountComparable(synced.accountId);
  const syncedUid = normalizeTicketAccountComparable(synced.currentAccountUid);
  const syncedPhone = normalizeTicketAccountDigits(synced.currentAccountPhone);
  const accountPlatformAccountId = normalizeTicketAccountComparable(account.platformAccountId);
  const accountHandle = normalizeTicketAccountComparable(account.publicHandle);
  const accountUsername = normalizeTicketAccountComparable(account.username);
  const accountHandleDigits = normalizeTicketAccountDigits(account.publicHandle);
  const accountUsernameDigits = normalizeTicketAccountDigits(account.username);
  const ignoreUuidRuntimeIdentity = account.platform === 'whatsapp';
  const syncedAccountIdForMatch = ignoreUuidRuntimeIdentity && isUuidLikeAccountUid(synced.accountId)
    ? ''
    : syncedAccountId;
  const syncedUidForMatch = ignoreUuidRuntimeIdentity && isUuidLikeAccountUid(synced.currentAccountUid)
    ? ''
    : syncedUid;
  return Boolean(
    (
      syncedAccountIdForMatch
      && (
        syncedAccountIdForMatch === accountPlatformAccountId
        || syncedAccountIdForMatch === accountHandle
        || syncedAccountIdForMatch === accountUsername
      )
    )
    || (
      syncedUidForMatch
      && (
        syncedUidForMatch === accountPlatformAccountId
        || syncedUidForMatch === accountHandle
        || syncedUidForMatch === accountUsername
      )
    )
    || (
      syncedPhone
      && (
        syncedPhone === accountHandleDigits
        || syncedPhone === accountUsernameDigits
      )
    )
  );
}

function decorateTicketStatsTreeAccountWithRuntimeName(
  account: TicketStatsTreeAccount,
  runtimeAccounts: ValidContactRuntimeAccountList | null | undefined
): TicketStatsTreeAccount {
  const matched = runtimeAccounts?.find((item) => syncedAccountMatchesTicketStatsTreeAccount(item, account));
  const runtimeDisplayName = matched ? ticketRuntimeDisplayName(matched) : '';
  if (!runtimeDisplayName) {
    return account;
  }
  const identifiers = [
    account.platformAccountId,
    account.publicHandle,
    account.username
  ];
  if (!shouldReplaceTicketAccountDisplayName(account.displayName, identifiers)) {
    return account;
  }
  return { ...account, displayName: runtimeDisplayName };
}

function decorateTicketStatsTreeWithRuntimeAccountNames(
  data: DesktopValidContactTicketStatsTreeResponseV1,
  runtimeAccounts: ValidContactRuntimeAccountList | null | undefined
): DesktopValidContactTicketStatsTreeResponseV1 {
  if (!runtimeAccounts?.length) {
    return data;
  }
  return {
    ...data,
    ticket: {
      ...data.ticket,
      accounts: data.ticket.accounts.map((account) => decorateTicketStatsTreeAccountWithRuntimeName(account, runtimeAccounts))
    }
  };
}

function ticketAccountPrimaryLabel(account: TicketStatsTreeAccount, index: number) {
  return account.displayName
    || displayTicketAccountHandle(account)
    || account.platformAccountId
    || `${validContactPlatformName(account.platform)} ${index + 1}`;
}

function isTicketAccountHandleUsable(handle: string | undefined, handleType: string | undefined) {
  if (handleType !== 'phone') {
    return true;
  }
  const digits = normalizeCandidateDigits(handle);
  return digits.length >= 7 && digits.length <= 15;
}

function displayTicketAccountHandle(account: TicketStatsTreeAccount) {
  const handle = account.publicHandle || account.username;
  const handleType = account.publicHandleType || (account.username ? 'username' : undefined);
  if (!isTicketAccountHandleUsable(handle, handleType)) {
    return '';
  }
  return displaySocialHandle(handle, handleType);
}

function ticketAccountSecondaryLabel(account: TicketStatsTreeAccount) {
  return [
    displayTicketAccountHandle(account),
    account.platformAccountId
  ].filter(Boolean).join(' / ') || '—';
}

function displayBusinessUsername(value: string | undefined) {
  const normalized = value?.trim();
  if (!normalized) {
    return '';
  }
  if (normalized.startsWith('usr_') && normalized.length > 4) {
    return normalized.slice(4);
  }
  return normalized;
}

function ticketAccountOwnerLabel(account: TicketStatsTreeAccount) {
  const employeeName = account.employeeName?.trim();
  const employeeId = account.employeeId?.trim();
  if (employeeName && employeeName !== employeeId && !employeeName.startsWith('usr_')) {
    return employeeName;
  }
  return displayBusinessUsername(employeeId || employeeName) || '—';
}

function ticketAccountCanUnbind(account: TicketStatsTreeAccount) {
  return account.canUnbind !== false
    && Number(account.stats?.addSuccessCount ?? 0) <= 0
    && Number(account.stats?.validCount ?? 0) <= 0;
}

function ticketAccountUnbindReasonLabel(account: TicketStatsTreeAccount, locale: Locale) {
  if (
    account.unbindReason === 'has_add_success'
    || Number(account.stats?.addSuccessCount ?? 0) > 0
    || Number(account.stats?.validCount ?? 0) > 0
  ) {
    return duplicateFanText(locale, 'ticket.unbindBlockedByAdded');
  }
  return account.unbindReason || duplicateFanText(locale, 'ticket.unbindFailed');
}

function addedContactCustomerLabel(item: DesktopValidContactAddedContactV1) {
  return item.displayName || item.contactAccount || item.contactUsername || item.phoneE164 || item.contactUid || '—';
}

function addedContactIdentityLabel(item: DesktopValidContactAddedContactV1) {
  return item.contactAccount || displaySocialHandle(item.contactUsername, 'username') || item.phoneE164 || item.contactUid || '—';
}

function addedContactAccountLabel(item: DesktopValidContactAddedContactV1) {
  return item.platformAccountDisplayName || displaySocialHandle(item.publicHandle, item.publicHandleType) || item.platformAccountId || '—';
}

function addedContactInvalidReasonLabel(reason: string | undefined, locale: Locale) {
  const normalized = reason?.trim();
  if (!normalized) {
    return '—';
  }
  const zh: Record<string, string> = {
    invalid_uid: 'UID 无效',
    duplicate_in_ticket: '工单内重复',
    duplicate_existing_contact: '已存在联系人',
    previously_counted_valid: '保护期内已计有效',
    check_error: '检测错误'
  };
  const en: Record<string, string> = {
    invalid_uid: 'Invalid UID',
    duplicate_in_ticket: 'Duplicate in ticket',
    duplicate_existing_contact: 'Existing contact',
    previously_counted_valid: 'Already counted',
    check_error: 'Check error'
  };
  return resolveDesktopUiBinaryValue(locale, zh[normalized], en[normalized]) || normalized;
}

function normalizeTicketTargetCount(value: string | number | null | undefined) {
  const raw = typeof value === 'number' ? String(value) : (value ?? '').trim();
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseInt(raw.replace(/[^\d]/g, ''), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return Math.min(parsed, 1000000000);
}

function ticketAccountTargetProgress(account: TicketStatsTreeAccount) {
  const explicitProgress = Number(account.targetProgress ?? 0);
  if (explicitProgress > 0) {
    return explicitProgress;
  }
  return Number(account.stats?.validCount ?? 0);
}

function ticketAccountTargetLabel(account: TicketStatsTreeAccount, locale: Locale) {
  const targetCount = Number(account.targetCount ?? 0);
  if (targetCount <= 0) {
    return duplicateFanText(locale, 'ticket.targetUnlimited');
  }
  return `${ticketAccountTargetProgress(account)}/${targetCount}`;
}

function ticketStatusColor(status: DesktopValidContactBindableTicketV1['status']) {
  if (status === 'receiving') {
    return 'green';
  }
  if (status === 'paused') {
    return 'orange';
  }
  return 'gray';
}

function ticketStatusLabel(status: DesktopValidContactBindableTicketV1['status'], locale: Locale) {
  const zhLabels: Record<string, string> = {
    draft: '草稿',
    receiving: '已启动',
    paused: '已暂停',
    stopped: '已停止',
    closed: '已结束',
    cancelled: '已取消'
  };
  const enLabels: Record<string, string> = {
    draft: 'Draft',
    receiving: 'Active',
    paused: 'Paused',
    stopped: 'Stopped',
    closed: 'Closed',
    cancelled: 'Cancelled'
  };
  return (resolveDesktopUiBinaryValue(locale, zhLabels[status], enLabels[status])) || status || '—';
}

function ticketBindingStatusLabel(ticket: DesktopValidContactBindableTicketV1, locale: Locale) {
  const bindingCount = Math.max(0, Number(ticket.bindingCount ?? 0));
  if (bindingCount > 0 || ticket.bindingStatus === 'bound' || ticket.bindingStatus === 'disabled') {
    const label = duplicateFanText(locale, 'ticket.bound');
    return bindingCount > 0 ? `${label} ${bindingCount}` : label;
  }
  if (ticket.disabledReason) {
    return ticket.disabledReason;
  }
  if (ticket.bindingStatus === 'unbound') {
    return resolveDesktopUiBinaryValue(locale, '待绑定', 'Unbound');
  }
  return ticket.bindingStatus || '—';
}

function ticketAllowsBindingMaintenance(status: DesktopValidContactBindableTicketV1['status']) {
  return status === 'receiving' || status === 'paused' || status === 'stopped';
}


function ticketAccountSnapshotStatusLabel(
  status: NonNullable<TicketStatsTreeAccount['snapshotStatus']> | undefined,
  locale: Locale
) {
  if (status === 'ready') {
    return duplicateFanText(locale, 'ticket.snapshotReady');
  }
  if (status === 'failed') {
    return duplicateFanText(locale, 'ticket.snapshotFailed');
  }
  return duplicateFanText(locale, 'ticket.snapshotBuilding');
}

function ticketAccountSnapshotStatusTip(
  account: TicketStatsTreeAccount,
  locale: Locale
) {
  if (account.snapshotStatus === 'ready') {
    return duplicateFanText(locale, 'ticket.snapshotReadyTip');
  }
  if (account.snapshotStatus === 'failed') {
    const base = duplicateFanText(locale, 'ticket.snapshotFailedTip');
    return account.snapshotError ? `${base} ${account.snapshotError}` : base;
  }
  return duplicateFanText(locale, 'ticket.snapshotBuildingTip');
}

function ticketAccountSnapshotStatusColor(status: NonNullable<TicketStatsTreeAccount['snapshotStatus']> | undefined) {
  if (status === 'ready') {
    return 'green';
  }
  if (status === 'failed') {
    return 'red';
  }
  return 'blue';
}

function ticketAccountSnapshotStatusBadge(account: TicketStatsTreeAccount, locale: Locale) {
  return (
    <Badge
      variant="light"
      color={ticketAccountSnapshotStatusColor(account.snapshotStatus)}
      title={ticketAccountSnapshotStatusTip(account, locale)}
    >
      {ticketAccountSnapshotStatusLabel(account.snapshotStatus, locale)}
    </Badge>
  );
}

function ticketAccountBindingStatusLabel(status: 'enabled' | 'disabled' | undefined, locale: Locale) {
  return status === 'disabled'
    ? duplicateFanText(locale, 'ticket.addDisabled')
    : duplicateFanText(locale, 'ticket.addEnabled');
}

function resolveRunErrorText(error: string | null, locale: Locale) {
  if (!error) {
    return '';
  }
  if (error === 'duplicate_fan_no_pending_items') {
    return duplicateFanText(locale, 'noPending');
  }
  if (error === 'auth_required' || error === 'duplicate_fan_auth_required') {
    return duplicateFanText(locale, 'authRequired');
  }
  return duplicateFanText(locale, 'actionFailed');
}

export function DuplicateFanDetectionPanel(props: DuplicateFanDetectionPanelProps) {
  const {
    bridge,
    locale,
    theme,
    initialContext = null,
    initialTab = 'current',
    entryMode = 'all',
    embedded = false,
    onClose
  } = props;
  const visibleTabs = useMemo<WorkbenchTab[]>(() => {
    if (entryMode === 'tickets') {
      return ['tickets'];
    }
    if (entryMode === 'duplicate') {
      return ['current', 'history'];
    }
    return ['current', 'history', 'tickets'];
  }, [entryMode]);
  const resolvedInitialTab = visibleTabs.includes(initialTab) ? initialTab : visibleTabs[0] ?? 'current';
  const [activeTab, setActiveTab] = useState<WorkbenchTab>(resolvedInitialTab);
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
  const [ticketList, setTicketList] = useState<DesktopValidContactBindableTicketListResponseV1>({ items: [], page: 1, pageSize: 20, total: 0 });
  const [ticketState, setTicketState] = useState<'idle' | 'loading' | 'binding'>('idle');
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [ticketBindTarget, setTicketBindTarget] = useState<DesktopValidContactBindableTicketV1 | null>(null);
  const [ticketBindOpened, setTicketBindOpened] = useState(false);
  const [ticketCandidates, setTicketCandidates] = useState<DesktopValidContactPlatformAccountCandidateListResponseV1>({ items: [], page: 1, pageSize: 50, total: 0 });
  const [ticketCandidateState, setTicketCandidateState] = useState<'idle' | 'loading'>('idle');
  const [ticketCandidateError, setTicketCandidateError] = useState<string | null>(null);
  const [selectedTicketAccountIds, setSelectedTicketAccountIds] = useState<string[]>([]);
  const [ticketSyncingContacts, setTicketSyncingContacts] = useState(false);
  const [ticketPlatform, setTicketPlatform] = useState<TicketPlatformFilter>('all');
  const [ticketLifecycle, setTicketLifecycle] = useState<TicketLifecycleFilter>('realtime');
  const [expandedTicketIds, setExpandedTicketIds] = useState<string[]>([]);
  const [ticketStatsTrees, setTicketStatsTrees] = useState<Record<string, TicketStatsTreeLoadState>>({});
  const [ticketBindingPatchTarget, setTicketBindingPatchTarget] = useState<string | null>(null);
  const [addedContactsModal, setAddedContactsModal] = useState<AddedContactsModalContext | null>(null);
  const [addedContactsState, setAddedContactsState] = useState<AddedContactsLoadState>({ status: 'idle' });
  const ticketListRequestSeqRef = useRef(0);
  const ticketStatsTreeRequestSeqRef = useRef<Record<string, number>>({});
  const addedContactsRequestSeqRef = useRef(0);
  const ticketRuntimeAccountsRef = useRef<ValidContactRuntimeAccountList>([]);

  useEffect(() => {
    setActiveTab(resolvedInitialTab);
  }, [resolvedInitialTab]);

  const serviceReady = Boolean(
    bridge?.getDuplicateFanWorkbenchSnapshot &&
    bridge.importDuplicateFanCurrentItems &&
    bridge.runDuplicateFanCurrentBatch
  );
  const ticketServiceReady = Boolean(
    bridge?.listBindableValidContactTickets &&
    bridge.listValidContactPlatformAccountCandidates &&
    bridge.bindSelectedValidContactPlatformAccountToTicket &&
    bridge.getValidContactTicketStatsTree &&
    bridge.listValidContactAddedContacts &&
    bridge.patchValidContactTicketAccountBinding &&
    bridge.deleteValidContactTicketAccountBinding
  );
  const showCurrentTab = visibleTabs.includes('current');
  const showHistoryTab = visibleTabs.includes('history');
  const showTicketsTab = visibleTabs.includes('tickets');
  const ticketOnlyMode = showTicketsTab && !showCurrentTab && !showHistoryTab;
  const hideWorkbenchTitle = false;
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
    (): Array<{ value: DesktopValidContactPlatformV1; label: string }> => [
      { value: 'whatsapp', label: 'WhatsApp' },
      { value: 'telegram', label: 'Telegram' }
    ],
    []
  );
  const ticketPlatformOptions = useMemo(
    (): Array<{ value: TicketPlatformFilter; label: string }> => [
      { value: 'all', label: duplicateFanText(locale, 'all') },
      ...platformOptions
    ],
    [locale, platformOptions]
  );
  const detectionModeOptions = useMemo(
    () => [
      { value: 'contact', label: duplicateFanText(locale, 'contact') },
      { value: 'external_uid', label: duplicateFanText(locale, 'platformId') },
      { value: 'username', label: 'Username' }
    ],
    [locale]
  );
  const filterOptions = useMemo(
    () => [
      { value: 'all', label: duplicateFanText(locale, 'all') },
      { value: 'pending', label: statusLabel('pending', locale) },
      { value: 'clean', label: statusLabel('clean', locale) },
      { value: 'duplicate', label: statusLabel('duplicate', locale) },
      { value: 'failed', label: statusLabel('failed', locale) }
    ],
    [locale]
  );

  const loadSnapshot = async () => {
    if (!bridge?.getDuplicateFanWorkbenchSnapshot) {
      setError(duplicateFanText(locale, 'workbenchUnavailable'));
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


  const rememberTicketRuntimeAccounts = (accounts: ValidContactRuntimeAccountList | null | undefined) => {
    if (!accounts?.length) {
      return ticketRuntimeAccountsRef.current;
    }
    const nextAccounts = [...ticketRuntimeAccountsRef.current];
    for (const account of accounts) {
      const accountId = normalizeTicketAccountComparable(account.accountId);
      const accountUid = normalizeTicketAccountComparable(account.currentAccountUid);
      const accountPhone = normalizeTicketAccountDigits(account.currentAccountPhone);
      const existingIndex = nextAccounts.findIndex((item) => {
        if (item.platform !== account.platform) {
          return false;
        }
        const itemAccountId = normalizeTicketAccountComparable(item.accountId);
        const itemUid = normalizeTicketAccountComparable(item.currentAccountUid);
        const itemPhone = normalizeTicketAccountDigits(item.currentAccountPhone);
        return Boolean(
          (accountPhone && itemPhone && accountPhone === itemPhone)
          || (accountId && itemAccountId && accountId === itemAccountId)
          || (accountUid && itemUid && accountUid === itemUid)
        );
      });
      if (existingIndex >= 0) {
        nextAccounts[existingIndex] = { ...nextAccounts[existingIndex], ...account };
      } else {
        nextAccounts.push(account);
      }
    }
    ticketRuntimeAccountsRef.current = nextAccounts;
    return nextAccounts;
  };

  const syncTicketRuntimeContacts = async (platform: TicketPlatformFilter = ticketPlatform) => {
    if (!bridge?.syncValidContactRuntimeContacts) {
      return null;
    }
    setTicketSyncingContacts(true);
    try {
      const result = await bridge.syncValidContactRuntimeContacts({
        platform: platform === 'all' ? 'all' : platform
      });
      if (!result.ok) {
        throw new Error(result.errorCode || result.message || result.status || 'valid_contact_runtime_contact_sync_failed');
      }
      rememberTicketRuntimeAccounts(result.accounts);
      return result;
    } finally {
      setTicketSyncingContacts(false);
    }
  };

  const loadBindableTickets = async () => {
    if (!ticketServiceReady) {
      setTicketError(duplicateFanText(locale, 'workbenchUnavailable'));
      return null;
    }
    const requestSeq = ticketListRequestSeqRef.current + 1;
    ticketListRequestSeqRef.current = requestSeq;
    setTicketState('loading');
    setTicketError(null);
    try {
      let nextList: DesktopValidContactBindableTicketListResponseV1;
      if (ticketPlatform === 'all') {
        const lists = await Promise.all(
          VALID_CONTACT_PLATFORMS.map((platform) =>
            bridge!.listBindableValidContactTickets!({
              platform,
              lifecycle: ticketLifecycle,
              page: 1,
              pageSize: 50
            })
          )
        );
        const items = lists
          .flatMap((list) => list.items)
          .sort((left, right) => {
            const rightTime = Date.parse(right.updatedAt || right.createdAt || '');
            const leftTime = Date.parse(left.updatedAt || left.createdAt || '');
            return (Number.isFinite(rightTime) ? rightTime : 0) - (Number.isFinite(leftTime) ? leftTime : 0);
          });
        nextList = {
          items,
          page: 1,
          pageSize: Math.max(50, items.length),
          total: lists.reduce((total, list) => total + list.total, 0)
        };
      } else {
        nextList = await bridge!.listBindableValidContactTickets!({
          platform: ticketPlatform,
          lifecycle: ticketLifecycle,
          page: 1,
          pageSize: 50
        });
      }
      if (ticketListRequestSeqRef.current === requestSeq) {
        setTicketList(nextList);
      }
      return nextList;
    } catch (err) {
      if (ticketListRequestSeqRef.current === requestSeq) {
        setTicketList({ items: [], page: 1, pageSize: 20, total: 0 });
        setTicketError(resolveTicketErrorText(err, locale));
      }
      return null;
    } finally {
      if (ticketListRequestSeqRef.current === requestSeq) {
        setTicketState('idle');
      }
    }
  };

  const loadTicketStatsTree = async (
    ticketId: string,
    runtimeAccounts: ValidContactRuntimeAccountList | null | undefined = ticketRuntimeAccountsRef.current
  ) => {
    if (!bridge?.getValidContactTicketStatsTree || !ticketId) {
      return null;
    }
    const requestSeq = (ticketStatsTreeRequestSeqRef.current[ticketId] ?? 0) + 1;
    ticketStatsTreeRequestSeqRef.current[ticketId] = requestSeq;
    setTicketStatsTrees((current) => ({ ...current, [ticketId]: { status: 'loading' } }));
    try {
      const data = decorateTicketStatsTreeWithRuntimeAccountNames(
        await bridge.getValidContactTicketStatsTree({ ticketId }),
        runtimeAccounts
      );
      if (ticketStatsTreeRequestSeqRef.current[ticketId] === requestSeq) {
        setTicketStatsTrees((current) => ({ ...current, [ticketId]: { status: 'ready', data } }));
      }
      return data;
    } catch (err) {
      if (ticketStatsTreeRequestSeqRef.current[ticketId] === requestSeq) {
        setTicketStatsTrees((current) => ({
          ...current,
          [ticketId]: { status: 'error', message: resolveTicketErrorText(err, locale) }
        }));
      }
      return null;
    }
  };

  const refreshExpandedTicketStatsTrees = async (
    ticketIds: string[] = expandedTicketIds,
    runtimeAccounts: ValidContactRuntimeAccountList | null | undefined = ticketRuntimeAccountsRef.current
  ) => {
    const uniqueTicketIds = Array.from(new Set(ticketIds.filter(Boolean)));
    if (uniqueTicketIds.length === 0) {
      return;
    }
    await Promise.allSettled(uniqueTicketIds.map((ticketId) => loadTicketStatsTree(ticketId, runtimeAccounts)));
  };

  const refreshBindableTickets = async () => {
    setTicketError(null);
    const expandedIds = [...expandedTicketIds];
    let runtimeAccounts: ValidContactRuntimeAccountList | null | undefined = ticketRuntimeAccountsRef.current;
    try {
      const syncResult = await syncTicketRuntimeContacts(ticketPlatform);
      runtimeAccounts = syncResult?.accounts?.length ? syncResult.accounts : ticketRuntimeAccountsRef.current;
    } catch (err) {
      setTicketError(resolveTicketErrorText(err, locale, 'ticket.syncContactsFailed'));
    }
    await loadBindableTickets();
    await refreshExpandedTicketStatsTrees(expandedIds, runtimeAccounts);
  };

  useEffect(() => {
    if (activeTab !== 'tickets') {
      return;
    }
    void refreshBindableTickets();
  }, [activeTab, ticketServiceReady, locale, ticketPlatform, ticketLifecycle]);

  useEffect(() => {
    setExpandedTicketIds([]);
    setTicketStatsTrees({});
  }, [ticketPlatform, ticketLifecycle]);

  const toggleTicketStatsTree = (ticket: DesktopValidContactBindableTicketV1) => {
    const ticketId = ticket.id;
    if (!ticketId) {
      return;
    }
    setExpandedTicketIds((current) => {
      if (current.includes(ticketId)) {
        return current.filter((item) => item !== ticketId);
      }
      const state = ticketStatsTrees[ticketId];
      const currentAccountCount = state?.status === 'ready'
        ? state.data.ticket.accounts.length
        : null;
      const expectedBindingCount = typeof ticket.bindingCount === 'number'
        ? ticket.bindingCount
        : null;
      const shouldReloadTree = !state
        || state.status === 'idle'
        || state.status === 'error'
        || (
          state.status === 'ready'
          && expectedBindingCount !== null
          && currentAccountCount !== expectedBindingCount
        );
      if (shouldReloadTree) {
        void loadTicketStatsTree(ticketId);
      }
      return [...current, ticketId];
    });
  };

  const loadAddedContacts = async (context: AddedContactsModalContext) => {
    if (!bridge?.listValidContactAddedContacts) {
      setAddedContactsState({ status: 'error', message: duplicateFanText(locale, 'workbenchUnavailable') });
      return;
    }
    const requestSeq = addedContactsRequestSeqRef.current + 1;
    addedContactsRequestSeqRef.current = requestSeq;
    setAddedContactsState({ status: 'loading' });
    try {
      const data = await bridge.listValidContactAddedContacts({
        ticketId: context.ticketId,
        bindingId: context.bindingId,
        platformAccountId: context.platformAccountId,
        date: context.date,
        page: context.page,
        pageSize: 20
      });
      if (addedContactsRequestSeqRef.current === requestSeq) {
        setAddedContactsState({ status: 'ready', data });
      }
    } catch (err) {
      if (addedContactsRequestSeqRef.current === requestSeq) {
        setAddedContactsState({ status: 'error', message: resolveTicketErrorText(err, locale, 'ticket.addedDetailsFailed') });
      }
    }
  };

  const openAddedContacts = (context: Omit<AddedContactsModalContext, 'page'>) => {
    const nextContext: AddedContactsModalContext = { ...context, page: 1 };
    setAddedContactsModal(nextContext);
    void loadAddedContacts(nextContext);
  };

  const changeAddedContactsPage = (page: number) => {
    setAddedContactsModal((current) => {
      if (!current) {
        return current;
      }
      const nextContext = { ...current, page };
      void loadAddedContacts(nextContext);
      return nextContext;
    });
  };

  const closeAddedContacts = () => {
    setAddedContactsModal(null);
    setAddedContactsState({ status: 'idle' });
  };

  const loadTicketCandidates = async (
    ticket: DesktopValidContactBindableTicketV1 | null,
    options?: { syncContacts?: boolean }
  ) => {
    if (!bridge?.listValidContactPlatformAccountCandidates) {
      setTicketCandidateError(duplicateFanText(locale, 'workbenchUnavailable'));
      return;
    }
    setTicketCandidateState('loading');
    setTicketCandidateError(null);
    try {
      let syncedAccounts: ValidContactRuntimeContactsSyncResult['accounts'] | null = null;
      if (options?.syncContacts) {
        const syncResult = await syncTicketRuntimeContacts(ticket?.platform ?? (ticketPlatform === 'all' ? 'all' : ticketPlatform));
        syncedAccounts = syncResult?.accounts ?? [];
      }
      const list = await bridge.listValidContactPlatformAccountCandidates({
        platform: ticket?.platform ?? (ticketPlatform === 'all' ? 'whatsapp' : ticketPlatform),
        ticketId: ticket?.id,
        onlineOnly: true,
        currentUserOnly: true,
        page: 1,
        pageSize: 50
      });
      const runtimeAccounts = syncedAccounts ?? ticketRuntimeAccountsRef.current;
      const decoratedItems = list.items.map((item) => decorateTicketCandidateWithRuntimeAccountName(item, runtimeAccounts));
      const visibleItems = syncedAccounts
        ? decoratedItems.filter((item) => syncedAccounts.some((account) => syncedAccountMatchesCandidate(account, item)))
        : decoratedItems;
      const visibleList = syncedAccounts
        ? { ...list, items: visibleItems, total: visibleItems.length }
        : { ...list, items: visibleItems };
      if (syncedAccounts && visibleList.items.length === 0) {
        setTicketCandidateError(duplicateFanText(locale, 'ticket.accountNotOnline'));
      }
      setTicketCandidates(visibleList);
      const selectable = visibleList.items.filter((item) => isTicketCandidateSelectableForTicket(ticket, item));
      setSelectedTicketAccountIds((current) => {
        const retained = current.filter((accountId) => {
          const currentCandidate = visibleList.items.find((item) => item.platformAccountId === accountId);
          return Boolean(currentCandidate && isTicketCandidateSelectableForTicket(ticket, currentCandidate));
        });
        if (retained.length > 0) {
          return retained;
        }
        return selectable[0]?.platformAccountId ? [selectable[0].platformAccountId] : [];
      });
    } catch (err) {
      setTicketCandidates({ items: [], page: 1, pageSize: 50, total: 0 });
      setSelectedTicketAccountIds([]);
      setTicketCandidateError(resolveTicketErrorText(err, locale, 'ticket.accountCandidateLoadFailed'));
    } finally {
      setTicketCandidateState('idle');
    }
  };

  const openBindTicketModal = (ticket: DesktopValidContactBindableTicketV1) => {
    setTicketBindTarget(ticket);
    setTicketBindOpened(true);
    setSelectedTicketAccountIds([]);
    void loadTicketCandidates(ticket, { syncContacts: true });
  };

  const closeBindTicketModal = () => {
    if (ticketState === 'binding') {
      return;
    }
    setTicketBindOpened(false);
    setTicketBindTarget(null);
    setTicketCandidateError(null);
  };

  const handleBindTicket = async () => {
    const selectedIds = selectedTicketAccountIds.filter(Boolean);
    if (!ticketBindTarget || selectedIds.length === 0 || !bridge?.bindSelectedValidContactPlatformAccountToTicket) {
      setTicketCandidateError(duplicateFanText(locale, 'ticket.accountRequired'));
      return;
    }
    setTicketState('binding');
    setTicketError(null);
    setTicketCandidateError(null);
    try {
      const selectedCandidates = selectedIds
        .map((accountId) => ticketCandidates.items.find((item) => item.platformAccountId === accountId))
        .filter((item): item is DesktopValidContactPlatformAccountCandidateV1 => Boolean(item));
      if (selectedCandidates.length === 0) {
        throw new Error('valid_contact_account_not_online');
      }
      const syncResult = await syncTicketRuntimeContacts(ticketBindTarget.platform);
      const runtimeAccounts = syncResult?.accounts?.length ? syncResult.accounts : ticketRuntimeAccountsRef.current;
      const missingOnlineCandidate = syncResult
        ? selectedCandidates.find((candidate) => !syncResult.accounts.some((account) => syncedAccountMatchesCandidate(account, candidate)))
        : null;
      if (missingOnlineCandidate) {
        throw new Error('valid_contact_account_not_online');
      }
      const boundTicketId = ticketBindTarget.id;
      const boundBindings: Array<{ candidate: DesktopValidContactPlatformAccountCandidateV1; bindingId: string }> = [];
      let successCount = 0;
      let failedCount = 0;
      let firstBindError: unknown = null;
      for (const candidate of selectedCandidates) {
        try {
          const bindingList = await bridge.bindSelectedValidContactPlatformAccountToTicket({
            ticketId: ticketBindTarget.id,
            platform: ticketBindTarget.platform,
            platformAccountId: candidate.platformAccountId
          });
          const boundBinding = bindingList.items.find((item) => item.platformAccountId === candidate.platformAccountId);
          if (boundBinding?.id) {
            boundBindings.push({ candidate, bindingId: boundBinding.id });
          }
          successCount += 1;
        } catch (err) {
          failedCount += 1;
          firstBindError = firstBindError ?? err;
        }
      }
      if (successCount === 0) {
        throw firstBindError ?? new Error('valid_contact_bind_failed');
      }
      let snapshotFailedCount = 0;
      let snapshotError: unknown = null;
      if (boundBindings.length > 0 && bridge.patchValidContactTicketAccountBindingSnapshot) {
        const snapshotSyncResult = await syncTicketRuntimeContacts(ticketBindTarget.platform);
        for (const binding of boundBindings) {
          try {
            if (
              snapshotSyncResult &&
              !snapshotSyncResult.accounts.some((account) => syncedAccountMatchesCandidate(account, binding.candidate))
            ) {
              throw new Error('valid_contact_account_not_online');
            }
            await bridge.patchValidContactTicketAccountBindingSnapshot({
              ticketId: boundTicketId,
              bindingId: binding.bindingId,
              status: 'ready'
            });
          } catch (err) {
            snapshotFailedCount += 1;
            snapshotError = snapshotError ?? err;
            try {
              await bridge.patchValidContactTicketAccountBindingSnapshot({
                ticketId: boundTicketId,
                bindingId: binding.bindingId,
                status: 'failed',
                errorMessage: normalizeDesktopBridgeError(err)
              });
            } catch {
              // Keep the original snapshot error visible to the user.
            }
          }
        }
      }
      setMessage(
        failedCount > 0
          ? `${duplicateFanText(locale, 'ticket.bindSuccess')} ${successCount}/${selectedCandidates.length}`
          : duplicateFanText(locale, 'ticket.bindSuccess')
      );
      setTicketBindOpened(false);
      setTicketBindTarget(null);
      setSelectedTicketAccountIds([]);
      await Promise.all([
        loadBindableTickets(),
        loadTicketStatsTree(boundTicketId, runtimeAccounts)
      ]);
      if (snapshotFailedCount > 0 && snapshotError) {
        setTicketError(resolveTicketErrorText(snapshotError, locale, 'ticket.snapshotFailed'));
      } else if (failedCount > 0 && firstBindError) {
        setTicketError(resolveTicketErrorText(firstBindError, locale, 'ticket.bindFailed'));
      }
    } catch (err) {
      setTicketCandidateError(resolveTicketErrorText(err, locale, 'ticket.bindFailed'));
    } finally {
      setTicketState('idle');
    }
  };

  const handlePatchTicketAccountBinding = async (
    ticket: DesktopValidContactBindableTicketV1,
    account: NonNullable<DesktopValidContactTicketStatsTreeResponseV1['ticket']['accounts']>[number],
    status: DesktopValidContactPatchAccountBindingRequestV1['status']
  ) => {
    const bindingId = account.bindingId?.trim();
    if (!bindingId || !bridge?.patchValidContactTicketAccountBinding) {
      setTicketError(duplicateFanText(locale, 'workbenchUnavailable'));
      return;
    }
    setTicketBindingPatchTarget(bindingId);
    setTicketError(null);
    try {
      await bridge.patchValidContactTicketAccountBinding({
        ticketId: ticket.id,
        bindingId,
        status
      });
      setMessage(duplicateFanText(locale, status === 'enabled' ? 'ticket.enableAddSuccess' : 'ticket.disableAddSuccess'));
      await Promise.all([
        loadBindableTickets(),
        loadTicketStatsTree(ticket.id)
      ]);
    } catch (err) {
      setTicketError(resolveTicketErrorText(err, locale, 'ticket.patchBindingFailed'));
    } finally {
      setTicketBindingPatchTarget(null);
    }
  };

  const handlePatchTicketAccountBindingTarget = async (
    ticket: DesktopValidContactBindableTicketV1,
    account: NonNullable<DesktopValidContactTicketStatsTreeResponseV1['ticket']['accounts']>[number],
    targetCount: number
  ) => {
    const bindingId = account.bindingId?.trim();
    if (!bindingId || !bridge?.patchValidContactTicketAccountBinding) {
      setTicketError(duplicateFanText(locale, 'workbenchUnavailable'));
      return;
    }
    setTicketBindingPatchTarget(bindingId);
    setTicketError(null);
    try {
      await bridge.patchValidContactTicketAccountBinding({
        ticketId: ticket.id,
        bindingId,
        targetCount
      });
      setMessage(duplicateFanText(locale, 'ticket.targetSaveSuccess'));
      await Promise.all([
        loadBindableTickets(),
        loadTicketStatsTree(ticket.id)
      ]);
    } catch (err) {
      setTicketError(resolveTicketErrorText(err, locale, 'ticket.targetSaveFailed'));
    } finally {
      setTicketBindingPatchTarget(null);
    }
  };

  const handleDeleteTicketAccountBinding = async (
    ticket: DesktopValidContactBindableTicketV1,
    account: TicketStatsTreeAccount
  ) => {
    const bindingId = account.bindingId?.trim();
    if (!bindingId || !bridge?.deleteValidContactTicketAccountBinding) {
      setTicketError(duplicateFanText(locale, 'workbenchUnavailable'));
      return;
    }
    if (!ticketAccountCanUnbind(account)) {
      setTicketError(ticketAccountUnbindReasonLabel(account, locale));
      return;
    }
    const confirmed = window.confirm(duplicateFanText(locale, 'ticket.confirmUnbind'));
    if (!confirmed) {
      return;
    }
    setTicketBindingPatchTarget(bindingId);
    setTicketError(null);
    try {
      await bridge.deleteValidContactTicketAccountBinding({
        ticketId: ticket.id,
        bindingId
      });
      setMessage(duplicateFanText(locale, 'ticket.unbindSuccess'));
      await Promise.all([
        loadBindableTickets(),
        loadTicketStatsTree(ticket.id)
      ]);
    } catch (err) {
      setTicketError(resolveTicketErrorText(err, locale, 'ticket.unbindFailed'));
    } finally {
      setTicketBindingPatchTarget(null);
    }
  };

  const handleTicketPlatformChange = (value: string | null) => {
    const nextPlatform: TicketPlatformFilter | null =
      value === 'all' || isValidContactPlatform(value) ? value : null;
    if (!nextPlatform || nextPlatform === ticketPlatform) {
      return;
    }
    setTicketPlatform(nextPlatform);
    setTicketList({ items: [], page: 1, pageSize: 20, total: 0 });
    setTicketError(null);
    setTicketBindOpened(false);
    setTicketBindTarget(null);
    setTicketCandidates({ items: [], page: 1, pageSize: 50, total: 0 });
    setTicketCandidateError(null);
    setSelectedTicketAccountIds([]);
  };

  const handleImport = async (mode: 'append' | 'replace') => {
    const importCurrentItems = bridge?.importDuplicateFanCurrentItems;
    if (!importCurrentItems) {
      setError(duplicateFanText(locale, 'importUnavailable'));
      return;
    }
    if (needsImportPlatform && !importPlatform) {
      setError(duplicateFanText(locale, 'selectPlatform'));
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
      setMessage(duplicateFanText(locale, 'imported'));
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
      setMessage(duplicateFanText(locale, 'detectionComplete'));
    });
  };

  const handleClear = async () => {
    if (!bridge?.clearDuplicateFanCurrentItems || busy || snapshot.currentItems.length === 0) {
      return;
    }
    const confirmed = window.confirm(duplicateFanText(locale, 'confirmClear'));
    if (!confirmed) {
      return;
    }
    await runAction(async () => {
      setSnapshot(await bridge.clearDuplicateFanCurrentItems!());
      setMessage(duplicateFanText(locale, 'currentCleared'));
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
    const confirmed = window.confirm(duplicateFanText(locale, 'confirmDeleteHistory'));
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
      ? window.confirm(duplicateFanText(locale, 'confirmReplaceCurrent'))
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
      setMessage(duplicateFanText(locale, 'restored'));
    });
  };

  const handleCopyItems = async (items: DesktopDuplicateFanWorkbenchItemV1[], copiedText: string) => {
    const text = buildCopyText(items);
    if (!text.trim()) {
      setMessage(duplicateFanText(locale, 'nothingToCopy'));
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setMessage(copiedText);
    } catch {
      setError(duplicateFanText(locale, 'copyFailed'));
    }
  };

  return (
    <section
      className="duplicate-fan-window"
      data-embedded={embedded ? 'true' : 'false'}
      role="dialog"
      aria-modal={embedded ? 'false' : 'true'}
      aria-label={duplicateFanText(locale, 'title')}
    >
      <MessageToast message={message} />
      <header className={`duplicate-fan-window__header ${embedded ? '' : 'window-drag-region'}`.trim()}>
        <div className="duplicate-fan-window__heading">
          <span className="duplicate-fan-window__icon" aria-hidden="true">
            <IconUsersGroup size={18} />
          </span>
          <div>
            <h1>{duplicateFanText(locale, 'title')}</h1>
            <p>{duplicateFanText(locale, 'headerLead')}</p>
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
          {hideWorkbenchTitle ? null : (
            <div className="duplicate-fan-workbench-title">
              <div className="duplicate-fan-workbench-title__copy">
                <h2>{ticketOnlyMode ? duplicateFanText(locale, 'tickets') : duplicateFanText(locale, 'title')}</h2>
                <p>{ticketOnlyMode ? duplicateFanText(locale, ticketLifecycle === 'history' ? 'ticket.historyEmptyLead' : 'ticket.emptyLead') : duplicateFanText(locale, 'workbenchLead')}</p>
              </div>
              {ticketOnlyMode ? (
                <TicketPlatformActions
                  locale={locale}
                  theme={theme}
                  platform={ticketPlatform}
                  platformOptions={ticketPlatformOptions}
                  loading={ticketState === 'loading' || ticketSyncingContacts}
                  onPlatformChange={handleTicketPlatformChange}
                  onRefresh={() => void refreshBindableTickets()}
                />
              ) : null}
            </div>
          )}
          {ticketOnlyMode ? (
            <TicketBindingPanel
              locale={locale}
              theme={theme}
              list={ticketList}
              loading={ticketState === 'loading' || ticketSyncingContacts}
              binding={ticketState === 'binding'}
              error={ticketError}
              statsTrees={ticketStatsTrees}
              expandedTicketIds={expandedTicketIds}
              patchingBindingId={ticketBindingPatchTarget}
              platform={ticketPlatform}
              platformOptions={ticketPlatformOptions}
              lifecycle={ticketLifecycle}
              hideHeading
              hideActions
              onPlatformChange={handleTicketPlatformChange}
              onLifecycleChange={(value) => setTicketLifecycle(value)}
              onToggleStats={toggleTicketStatsTree}
              onPatchBinding={(ticket, account, status) => void handlePatchTicketAccountBinding(ticket, account, status)}
              onPatchTarget={(ticket, account, targetCount) => void handlePatchTicketAccountBindingTarget(ticket, account, targetCount)}
              onDeleteBinding={(ticket, account) => void handleDeleteTicketAccountBinding(ticket, account)}
              onOpenAddedContacts={openAddedContacts}
              onRefresh={() => void refreshBindableTickets()}
              onBind={(ticket) => openBindTicketModal(ticket)}
            />
          ) : (
            <Tabs
              value={activeTab}
              onChange={(value) => setActiveTab(value === 'history' || value === 'tickets' ? value : 'current')}
              className="duplicate-fan-workbench-tabs"
            >
              <Tabs.List>
                {showCurrentTab ? (
                  <Tabs.Tab value="current" leftSection={<IconSearch size={15} />}>
                    {duplicateFanText(locale, 'current')}
                  </Tabs.Tab>
                ) : null}
                {showHistoryTab ? (
                  <Tabs.Tab value="history" leftSection={<IconHistory size={15} />}>
                    {duplicateFanText(locale, 'history')}
                  </Tabs.Tab>
                ) : null}
                {showTicketsTab ? (
                  <Tabs.Tab value="tickets" leftSection={<IconTicket size={15} />}>
                    {duplicateFanText(locale, 'tickets')}
                  </Tabs.Tab>
                ) : null}
              </Tabs.List>

            <Tabs.Panel value="current">
              <Stack gap="sm">
                <Group justify="space-between" align="center" gap="sm" className="duplicate-fan-toolbar">
                  <Group gap="xs" className="duplicate-fan-window__stat-row">
                    <Badge variant="light" color="gray">{duplicateFanText(locale, 'stat.current', { count: snapshot.currentItems.length })}</Badge>
                    <Badge variant="light" color="green">{duplicateFanText(locale, 'stat.clean', { count: statusCounts.clean })}</Badge>
                    <Badge variant="light" color="red">{duplicateFanText(locale, 'stat.duplicate', { count: statusCounts.duplicate })}</Badge>
                    <Badge variant="light" color="orange">{duplicateFanText(locale, 'stat.pending', { count: pendingCount })}</Badge>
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
                      onClick={() => void handleCopyItems(filteredCurrentItems, duplicateFanText(locale, 'copiedCurrent'))}
                      disabled={filteredCurrentItems.length === 0}
                    >
                      {duplicateFanText(locale, 'copy')}
                    </Button>
                    <Button
                      variant="light"
                      leftSection={<IconUpload size={15} />}
                      onClick={() => setImportOpened(true)}
                      disabled={busy || !serviceReady}
                    >
                      {duplicateFanText(locale, 'importData')}
                    </Button>
                    <Button
                      className="duplicate-fan-run-button"
                      leftSection={<IconPlayerPlay size={15} />}
                      loading={busy}
                      onClick={() => void handleRun()}
                      disabled={!serviceReady || pendingCount === 0 || busy}
                    >
                      {duplicateFanText(locale, 'run')}
                    </Button>
                    <Button
                      variant="default"
                      leftSection={<IconTrash size={15} />}
                      onClick={() => void handleClear()}
                      disabled={busy || snapshot.currentItems.length === 0}
                    >
                      {duplicateFanText(locale, 'clear')}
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

            <Tabs.Panel value="history">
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
                  onCopyClean={(items) => void handleCopyItems(items, duplicateFanText(locale, 'copiedClean'))}
                  onCopyDuplicate={(items) => void handleCopyItems(items, duplicateFanText(locale, 'copiedDuplicate'))}
                />
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value="tickets">
              <TicketBindingPanel
                locale={locale}
                theme={theme}
                list={ticketList}
                loading={ticketState === 'loading' || ticketSyncingContacts}
                binding={ticketState === 'binding'}
                error={ticketError}
                statsTrees={ticketStatsTrees}
                expandedTicketIds={expandedTicketIds}
                patchingBindingId={ticketBindingPatchTarget}
                platform={ticketPlatform}
                platformOptions={ticketPlatformOptions}
                lifecycle={ticketLifecycle}
                onPlatformChange={handleTicketPlatformChange}
                onLifecycleChange={(value) => setTicketLifecycle(value)}
                onToggleStats={toggleTicketStatsTree}
                onPatchBinding={(ticket, account, status) => void handlePatchTicketAccountBinding(ticket, account, status)}
                onPatchTarget={(ticket, account, targetCount) => void handlePatchTicketAccountBindingTarget(ticket, account, targetCount)}
                onDeleteBinding={(ticket, account) => void handleDeleteTicketAccountBinding(ticket, account)}
                onOpenAddedContacts={openAddedContacts}
                onRefresh={() => void refreshBindableTickets()}
                onBind={(ticket) => openBindTicketModal(ticket)}
              />
            </Tabs.Panel>

            </Tabs>
          )}
        </Stack>
      </main>

      <TicketAccountSelectionModal
        locale={locale}
        opened={ticketBindOpened}
        ticket={ticketBindTarget}
        candidates={ticketCandidates}
        selectedAccountIds={selectedTicketAccountIds}
        loading={ticketCandidateState === 'loading' || ticketSyncingContacts}
        binding={ticketState === 'binding'}
        error={ticketCandidateError}
        theme={theme}
        onToggle={(accountId, checked) => {
          setSelectedTicketAccountIds((current) => {
            if (checked) {
              return current.includes(accountId) ? current : [...current, accountId];
            }
            return current.filter((item) => item !== accountId);
          });
        }}
        onRefresh={() => void loadTicketCandidates(ticketBindTarget, { syncContacts: true })}
        onClose={closeBindTicketModal}
        onConfirm={() => void handleBindTicket()}
      />

      <AddedContactsModal
        locale={locale}
        theme={theme}
        context={addedContactsModal}
        state={addedContactsState}
        onPageChange={changeAddedContactsPage}
        onClose={closeAddedContacts}
      />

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


function TicketPlatformActions(props: {
  locale: Locale;
  theme: DesktopWindowTheme;
  platform: TicketPlatformFilter;
  platformOptions: Array<{ value: TicketPlatformFilter; label: string }>;
  loading: boolean;
  onPlatformChange: (value: string | null) => void;
  onRefresh: () => void;
}) {
  return (
    <Group gap="xs" wrap="nowrap" className="duplicate-fan-ticket-actions">
      <Select
        aria-label={duplicateFanText(props.locale, 'ticket.platform')}
        value={props.platform}
        data={props.platformOptions}
        onChange={props.onPlatformChange}
        size="xs"
        w={132}
        allowDeselect={false}
        classNames={{
          ...themedSelectClassNames,
          dropdown: `${themedSelectClassNames.dropdown} duplicate-fan-ticket-actions__dropdown duplicate-fan-ticket-actions__dropdown--${props.theme}`
        }}
        comboboxProps={ticketPlatformComboboxProps}
      />
      <Button
        variant="subtle"
        size="xs"
        leftSection={<IconRefresh size={15} />}
        loading={props.loading}
        onClick={props.onRefresh}
      >
        {duplicateFanText(props.locale, 'ticket.refresh')}
      </Button>
    </Group>
  );
}


type TicketMetricStats = DesktopValidContactTicketStatsTreeResponseV1['ticket']['stats'] | DesktopValidContactBindableTicketV1['bindingStats'] | undefined;

type TicketMetricKey = 'visitCount' | 'clickCount' | 'addSuccessCount' | 'validCount' | 'invalidCount';

const TICKET_METRIC_KEYS: TicketMetricKey[] = ['visitCount', 'clickCount', 'addSuccessCount', 'validCount', 'invalidCount'];

function ticketMetricValue(stats: TicketMetricStats, key: TicketMetricKey, empty = false) {
  if (empty) {
    return '—';
  }
  return stats?.[key] ?? 0;
}

function renderTicketMetricCells(stats: TicketMetricStats, empty = false, onAddedClick?: () => void) {
  return TICKET_METRIC_KEYS.map((key) => (
    <Table.Td key={key} className="duplicate-fan-ticket-metric-cell" data-stat={key}>
      {key === 'addSuccessCount' && !empty && Number(stats?.addSuccessCount ?? 0) > 0 && onAddedClick ? (
        <button type="button" className="duplicate-fan-ticket-metric-link" onClick={onAddedClick}>
          {ticketMetricValue(stats, key, empty)}
        </button>
      ) : (
        ticketMetricValue(stats, key, empty)
      )}
    </Table.Td>
  ));
}

function ticketOnlineStatusLabel(status: string | undefined, locale: Locale) {
  const zhLabels: Record<string, string> = {
    online: '在线',
    offline: '离线',
    unknown: '未知'
  };
  const enLabels: Record<string, string> = {
    online: 'Online',
    offline: 'Offline',
    unknown: 'Unknown'
  };
  return status ? ((resolveDesktopUiBinaryValue(locale, zhLabels[status], enLabels[status])) || status) : '—';
}

function TicketBindingPanel(props: {
  locale: Locale;
  theme: DesktopWindowTheme;
  list: DesktopValidContactBindableTicketListResponseV1;
  loading: boolean;
  binding: boolean;
  error: string | null;
  statsTrees: Record<string, TicketStatsTreeLoadState>;
  expandedTicketIds: string[];
  patchingBindingId: string | null;
  platform: TicketPlatformFilter;
  platformOptions: Array<{ value: TicketPlatformFilter; label: string }>;
  lifecycle: TicketLifecycleFilter;
  hideHeading?: boolean;
  hideActions?: boolean;
  onPlatformChange: (value: string | null) => void;
  onLifecycleChange: (value: TicketLifecycleFilter) => void;
  onToggleStats: (ticket: DesktopValidContactBindableTicketV1) => void;
  onPatchBinding: (
    ticket: DesktopValidContactBindableTicketV1,
    account: NonNullable<DesktopValidContactTicketStatsTreeResponseV1['ticket']['accounts']>[number],
    status: DesktopValidContactPatchAccountBindingRequestV1['status']
  ) => void;
  onPatchTarget: (
    ticket: DesktopValidContactBindableTicketV1,
    account: NonNullable<DesktopValidContactTicketStatsTreeResponseV1['ticket']['accounts']>[number],
    targetCount: number
  ) => void;
  onDeleteBinding: (
    ticket: DesktopValidContactBindableTicketV1,
    account: TicketStatsTreeAccount
  ) => void;
  onOpenAddedContacts: (context: Omit<AddedContactsModalContext, 'page'>) => void;
  onRefresh: () => void;
  onBind: (ticket: DesktopValidContactBindableTicketV1) => void;
}) {
  const platformName = ticketPlatformFilterName(props.platform, props.locale);
  const showToolbar = !props.hideHeading || !props.hideActions;
  const isHistory = props.lifecycle === 'history';
  const lifecycleTabs = (
    <Tabs
      value={props.lifecycle}
      onChange={(value) => props.onLifecycleChange(value === 'history' ? 'history' : 'realtime')}
      className="duplicate-fan-ticket-lifecycle-tabs"
    >
      <Tabs.List>
        <Tabs.Tab value="realtime">{duplicateFanText(props.locale, 'ticket.realtime')}</Tabs.Tab>
        <Tabs.Tab value="history">{duplicateFanText(props.locale, 'ticket.history')}</Tabs.Tab>
      </Tabs.List>
    </Tabs>
  );
  return (
    <Stack gap="sm">
      {showToolbar ? (
        <Group justify="space-between" align="center" gap="sm" className="duplicate-fan-toolbar">
          <Group gap="sm" align="center" className="duplicate-fan-ticket-toolbar-left">
            {props.hideHeading ? null : (
              <div className="duplicate-fan-ticket-account">
                <Text size="sm" fw={600}>{duplicateFanText(props.locale, 'tickets')}</Text>
                <Text size="xs" c="dimmed">{duplicateFanText(props.locale, isHistory ? 'ticket.historyEmptyLead' : 'ticket.emptyLead', { platform: platformName })}</Text>
              </div>
            )}
            {lifecycleTabs}
          </Group>
          {props.hideActions ? null : (
            <TicketPlatformActions
              locale={props.locale}
              theme={props.theme}
              platform={props.platform}
              platformOptions={props.platformOptions}
              loading={props.loading}
              onPlatformChange={props.onPlatformChange}
              onRefresh={props.onRefresh}
            />
          )}
        </Group>
      ) : (
        <Group justify="space-between" align="center" gap="sm" className="duplicate-fan-toolbar">
          {lifecycleTabs}
        </Group>
      )}
      {props.error ? <div className="duplicate-fan-status-line" data-tone="danger">{props.error}</div> : null}
      {props.list.items.length ? (
        <div className="duplicate-fan-table-shell">
          <Table stickyHeader highlightOnHover className="duplicate-fan-table duplicate-fan-ticket-table">
            <Table.Thead>
              <Table.Tr>
                <Table.Th />
                <Table.Th>{duplicateFanText(props.locale, 'ticket.name')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.salesperson')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.status')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.bindingStatus')}</Table.Th>
                <Table.Th className="duplicate-fan-ticket-metric-head">{duplicateFanText(props.locale, 'ticket.visit')}</Table.Th>
                <Table.Th className="duplicate-fan-ticket-metric-head">{duplicateFanText(props.locale, 'ticket.click')}</Table.Th>
                <Table.Th className="duplicate-fan-ticket-metric-head">{duplicateFanText(props.locale, 'ticket.added')}</Table.Th>
                <Table.Th className="duplicate-fan-ticket-metric-head">{duplicateFanText(props.locale, 'ticket.valid')}</Table.Th>
                <Table.Th className="duplicate-fan-ticket-metric-head">{duplicateFanText(props.locale, 'ticket.invalid')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {props.list.items.flatMap((ticket) => {
                const bindingCount = Math.max(0, Number(ticket.bindingCount ?? 0));
                const isBound = bindingCount > 0 || ticket.bindingStatus === 'bound' || ticket.bindingStatus === 'disabled';
                const canOpenBinding = !isHistory && ticketAllowsBindingMaintenance(ticket.status) && (ticket.canBind || isBound);
                const disabled = props.loading || props.binding || !canOpenBinding;
                const treeState = props.statsTrees[ticket.id];
                const expanded = props.expandedTicketIds.includes(ticket.id);
                const rowStats = treeState?.status === 'ready' ? treeState.data.ticket.stats : ticket.bindingStats;
                const rows = [
                  <Table.Tr key={ticket.id} className="duplicate-fan-ticket-row" data-expanded={expanded ? 'true' : 'false'}>
                    <Table.Td className="duplicate-fan-ticket-index-cell">
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        className="duplicate-fan-ticket-expand-action"
                        aria-label={expanded ? duplicateFanText(props.locale, 'ticket.collapseStats') : duplicateFanText(props.locale, 'ticket.expandStats')}
                        title={expanded ? duplicateFanText(props.locale, 'ticket.collapseStats') : duplicateFanText(props.locale, 'ticket.expandStats')}
                        onClick={() => props.onToggleStats(ticket)}
                      >
                        {expanded ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
                      </ActionIcon>
                    </Table.Td>
                    <Table.Td>
                      <div className="duplicate-fan-ticket-title-wrap">
                        {renderValidContactPlatformIcon(ticket.platform)}
                        <div className="duplicate-fan-cell-main duplicate-fan-ticket-title-cell">
                          <button
                            type="button"
                            className="duplicate-fan-ticket-title-button"
                            disabled={disabled}
                            title={duplicateFanText(props.locale, 'ticket.bind')}
                            onClick={() => props.onBind(ticket)}
                          >
                            {ticket.name || '—'}
                          </button>
                          <span className="duplicate-fan-ticket-no-line">
                            <span title={ticket.ticketNo || undefined}>{ticket.ticketNo || '—'}</span>
                            {ticket.ticketNo ? (
                              <ActionIcon
                                size="xs"
                                variant="subtle"
                                className="duplicate-fan-ticket-copy-action"
                                aria-label="复制工单号"
                                title="复制工单号"
                                onClick={() => void navigator.clipboard.writeText(ticket.ticketNo || '')}
                              >
                                <IconCopy size={12} />
                              </ActionIcon>
                            ) : null}
                          </span>
                        </div>
                      </div>
                    </Table.Td>
                    <Table.Td>—</Table.Td>
                    <Table.Td><Badge variant="light" color={ticketStatusColor(ticket.status)}>{ticketStatusLabel(ticket.status, props.locale)}</Badge></Table.Td>
                    <Table.Td>
                      {canOpenBinding ? (
                        <button
                          type="button"
                          className="duplicate-fan-ticket-status-tag-button"
                          disabled={disabled}
                          title={duplicateFanText(props.locale, 'ticket.bind')}
                          onClick={() => props.onBind(ticket)}
                        >
                          <Badge variant="light" color={isBound ? 'green' : 'blue'}>
                            {ticketBindingStatusLabel(ticket, props.locale)}
                          </Badge>
                        </button>
                      ) : (
                        <Badge variant="light" color={isBound ? 'green' : 'gray'}>
                          {ticketBindingStatusLabel(ticket, props.locale)}
                        </Badge>
                      )}
                    </Table.Td>
                    {renderTicketMetricCells(
                      rowStats,
                      ticket.bindingStatus !== 'bound' && treeState?.status !== 'ready',
                      () => props.onOpenAddedContacts({
                        title: `${ticket.name || ticket.ticketNo || duplicateFanText(props.locale, 'tickets')} · ${duplicateFanText(props.locale, 'ticket.addedDetails')}`,
                        ticketId: ticket.id
                      })
                    )}
                  </Table.Tr>
                ];
                if (expanded) {
                  if (!treeState || treeState.status === 'idle' || treeState.status === 'loading') {
                    rows.push(
                      <Table.Tr key={`${ticket.id}:stats-loading`} className="duplicate-fan-ticket-child-row" data-level="status">
                        <Table.Td colSpan={10} className="duplicate-fan-ticket-tree-status-cell">{duplicateFanText(props.locale, 'ticket.statsLoading')}</Table.Td>
                      </Table.Tr>
                    );
                  } else if (treeState.status === 'error') {
                    rows.push(
                      <Table.Tr key={`${ticket.id}:stats-error`} className="duplicate-fan-ticket-child-row" data-level="status">
                        <Table.Td colSpan={10} className="duplicate-fan-ticket-tree-status-cell" data-tone="danger">{treeState.message || duplicateFanText(props.locale, 'ticket.statsFailed')}</Table.Td>
                      </Table.Tr>
                    );
                  } else if (!treeState.data.ticket.accounts.length) {
                    rows.push(
                      <Table.Tr key={`${ticket.id}:stats-empty`} className="duplicate-fan-ticket-child-row" data-level="status">
                        <Table.Td colSpan={10} className="duplicate-fan-ticket-tree-status-cell">{duplicateFanText(props.locale, 'ticket.noAccounts')}</Table.Td>
                      </Table.Tr>
                    );
                  } else {
                    treeState.data.ticket.accounts.forEach((account, accountIndex) => {
                      const accountKey = account.bindingId || account.platformAccountId || `${ticket.id}:account:${accountIndex}`;
                      const accountStatus = account.status === 'disabled' ? 'disabled' : 'enabled';
                      const nextAccountStatus = accountStatus === 'disabled' ? 'enabled' : 'disabled';
                      const canPatchBinding = Boolean(account.bindingId) && ticketAllowsBindingMaintenance(ticket.status);
                      const canUnbind = Boolean(account.bindingId) && ticketAllowsBindingMaintenance(ticket.status) && ticketAccountCanUnbind(account);
                      const patching = Boolean(account.bindingId && props.patchingBindingId === account.bindingId);
                      rows.push(
                        <Table.Tr key={`${ticket.id}:account:${accountKey}`} className="duplicate-fan-ticket-child-row" data-level="account">
                          <Table.Td />
                          <Table.Td className="duplicate-fan-ticket-tree-main-cell">
                            <div className="duplicate-fan-cell-main duplicate-fan-ticket-tree-main" data-level="account">
                              <strong title={ticketAccountPrimaryLabel(account, accountIndex)}>{ticketAccountPrimaryLabel(account, accountIndex)}</strong>
                              <span title={ticketAccountSecondaryLabel(account)}>{ticketAccountSecondaryLabel(account)}</span>
                            </div>
                          </Table.Td>
                          <Table.Td>{ticketAccountOwnerLabel(account)}</Table.Td>
                          <Table.Td>{ticketOnlineStatusLabel(account.onlineStatus, props.locale)}</Table.Td>
                          <Table.Td>
                            <Group gap={4} wrap="nowrap" align="center">
                              <button
                                type="button"
                                className="duplicate-fan-ticket-status-tag-button"
                                disabled={!canPatchBinding || props.loading || props.binding || patching}
                                title={duplicateFanText(props.locale, accountStatus === 'disabled' ? 'ticket.enableAdd' : 'ticket.disableAdd')}
                                onClick={() => props.onPatchBinding(ticket, account, nextAccountStatus)}
                              >
                                <Badge variant="light" color={accountStatus === 'disabled' ? 'gray' : 'green'}>
                                  {ticketAccountBindingStatusLabel(accountStatus, props.locale)}
                                </Badge>
                              </button>
                              {ticketAccountSnapshotStatusBadge(account, props.locale)}
                              {account.targetReached ? (
                                <Badge variant="light" color="orange">
                                  {duplicateFanText(props.locale, 'ticket.targetReached')}
                                </Badge>
                              ) : null}
                              <ActionIcon
                                size="sm"
                                variant="subtle"
                                color="red"
                                loading={patching}
                                disabled={!canUnbind || props.loading || props.binding || patching}
                                aria-label={duplicateFanText(props.locale, 'ticket.unbind')}
                                title={canUnbind ? duplicateFanText(props.locale, 'ticket.unbind') : ticketAccountUnbindReasonLabel(account, props.locale)}
                                onClick={() => props.onDeleteBinding(ticket, account)}
                              >
                                <IconTrash size={14} />
                              </ActionIcon>
                            </Group>
                            <TicketAccountTargetControl
                              locale={props.locale}
                              account={account}
                              disabled={!canPatchBinding || props.loading || props.binding || patching}
                              loading={patching}
                              onSave={(targetCount) => props.onPatchTarget(ticket, account, targetCount)}
                            />
                          </Table.Td>
                          {renderTicketMetricCells(account.stats, false, () => props.onOpenAddedContacts({
                            title: `${ticketAccountPrimaryLabel(account, accountIndex)} · ${duplicateFanText(props.locale, 'ticket.addedDetails')}`,
                            ticketId: ticket.id,
                            bindingId: account.bindingId,
                            platformAccountId: account.platformAccountId
                          }))}
                        </Table.Tr>
                      );
                      (account.dailyStats || []).forEach((daily) => {
                        rows.push(
                          <Table.Tr key={`${ticket.id}:account:${accountKey}:day:${daily.date}`} className="duplicate-fan-ticket-child-row" data-level="day">
                            <Table.Td />
                            <Table.Td className="duplicate-fan-ticket-tree-main-cell">
                              <div className="duplicate-fan-cell-main duplicate-fan-ticket-tree-main" data-level="day">
                                <strong>{daily.date}</strong>
                              </div>
                            </Table.Td>
                            <Table.Td />
                            <Table.Td />
                            <Table.Td />
                            {renderTicketMetricCells(daily.stats, false, () => props.onOpenAddedContacts({
                              title: `${daily.date} · ${duplicateFanText(props.locale, 'ticket.addedDetails')}`,
                              ticketId: ticket.id,
                              bindingId: account.bindingId,
                              platformAccountId: account.platformAccountId,
                              date: daily.date
                            }))}
                          </Table.Tr>
                        );
                      });
                    });
                  }
                }
                return rows;
              })}
            </Table.Tbody>
          </Table>
        </div>
      ) : !props.loading ? (
        <div className="duplicate-fan-empty-state">
          <strong>{duplicateFanText(props.locale, isHistory ? 'ticket.historyEmptyTitle' : 'ticket.emptyTitle')}</strong>
          <span>{duplicateFanText(props.locale, isHistory ? 'ticket.historyEmptyLead' : 'ticket.emptyLead', { platform: platformName })}</span>
        </div>
      ) : null}
    </Stack>
  );
}

function AddedContactsModal(props: {
  locale: Locale;
  theme: DesktopWindowTheme;
  context: AddedContactsModalContext | null;
  state: AddedContactsLoadState;
  onPageChange: (page: number) => void;
  onClose: () => void;
}) {
  const data = props.state.status === 'ready' ? props.state.data : null;
  const page = data?.page ?? props.context?.page ?? 1;
  const pageSize = data?.pageSize ?? 20;
  const total = data?.total ?? 0;
  const maxPage = Math.max(1, Math.ceil(total / Math.max(pageSize, 1)));
  const loading = props.state.status === 'loading';
  return (
    <ThemedModal
      opened={Boolean(props.context)}
      onClose={props.onClose}
      title={props.context?.title || duplicateFanText(props.locale, 'ticket.addedDetails')}
      centered
      size="xl"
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
      <Stack gap="sm">
        {props.state.status === 'error' ? (
          <div className="duplicate-fan-status-line" data-tone="danger">{props.state.message || duplicateFanText(props.locale, 'ticket.addedDetailsFailed')}</div>
        ) : null}
        <div className="duplicate-fan-table-shell duplicate-fan-added-contact-shell">
          <Table stickyHeader highlightOnHover className="duplicate-fan-table duplicate-fan-added-contact-table">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.customer')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.contactIdentity')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.account')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.salesperson')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.status')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.invalidReason')}</Table.Th>
                <Table.Th>{duplicateFanText(props.locale, 'ticket.foundAt')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={7} className="duplicate-fan-ticket-tree-status-cell">{duplicateFanText(props.locale, 'ticket.statsLoading')}</Table.Td>
                </Table.Tr>
              ) : data?.items.length ? (
                data.items.map((item) => (
                  <Table.Tr key={item.id}>
                    <Table.Td>
                      <div className="duplicate-fan-cell-main">
                        <strong title={addedContactCustomerLabel(item)}>{addedContactCustomerLabel(item)}</strong>
                        <span title={item.contactUid}>{item.contactUid || '—'}</span>
                      </div>
                    </Table.Td>
                    <Table.Td>{addedContactIdentityLabel(item)}</Table.Td>
                    <Table.Td>
                      <div className="duplicate-fan-cell-main">
                        <strong title={addedContactAccountLabel(item)}>{addedContactAccountLabel(item)}</strong>
                        <span>{validContactPlatformName(item.platform)}</span>
                      </div>
                    </Table.Td>
                    <Table.Td>{displayBusinessUsername(item.employeeName || item.employeeId) || '—'}</Table.Td>
                    <Table.Td>
                      <Badge variant="light" color={item.status === 'valid' ? 'green' : 'orange'}>
                        {duplicateFanText(props.locale, item.status === 'valid' ? 'ticket.valid' : 'ticket.invalid')}
                      </Badge>
                    </Table.Td>
                    <Table.Td>{item.status === 'invalid' ? addedContactInvalidReasonLabel(item.invalidReason, props.locale) : '—'}</Table.Td>
                    <Table.Td>{formatDateTime(item.occurredAt || item.checkedAt || item.createdAt, props.locale)}</Table.Td>
                  </Table.Tr>
                ))
              ) : (
                <Table.Tr>
                  <Table.Td colSpan={7} className="duplicate-fan-ticket-tree-status-cell">{duplicateFanText(props.locale, 'ticket.noAccounts')}</Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </div>
        <Group justify="space-between" align="center">
          <Text size="xs" c="dimmed">
            {total ? `${page}/${maxPage} · ${total}` : '0'}
          </Text>
          <Group gap="xs">
            <Button size="xs" variant="default" disabled={loading || page <= 1} onClick={() => props.onPageChange(page - 1)}>
              上一页
            </Button>
            <Button size="xs" variant="default" disabled={loading || page >= maxPage} onClick={() => props.onPageChange(page + 1)}>
              下一页
            </Button>
          </Group>
        </Group>
      </Stack>
    </ThemedModal>
  );
}

function TicketAccountTargetControl(props: {
  locale: Locale;
  account: TicketStatsTreeAccount;
  disabled: boolean;
  loading: boolean;
  onSave: (targetCount: number) => void;
}) {
  const initialValue = Number(props.account.targetCount ?? 0) > 0 ? String(props.account.targetCount) : '';
  const [value, setValue] = useState<string | number>(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [props.account.bindingId, initialValue]);

  const normalized = normalizeTicketTargetCount(value);
  const currentNormalized = normalizeTicketTargetCount(initialValue);
  const dirty = normalized !== currentNormalized;

  return (
    <div className="duplicate-fan-ticket-target-control">
      <Text size="xs" c="dimmed" className="duplicate-fan-ticket-target-summary">
        {duplicateFanText(props.locale, 'ticket.targetCount')}：{ticketAccountTargetLabel(props.account, props.locale)}
      </Text>
      <Group gap={4} wrap="nowrap" align="center">
        <NumberInput
          aria-label={duplicateFanText(props.locale, 'ticket.targetCount')}
          value={value}
          onChange={(next) => setValue(next)}
          min={0}
          max={1000000000}
          allowDecimal={false}
          allowNegative={false}
          size="xs"
          w={96}
          thousandSeparator=","
          placeholder={duplicateFanText(props.locale, 'ticket.targetUnlimited')}
          disabled={props.disabled}
          classNames={themedFieldClassNames}
        />
        <Button
          size="compact-xs"
          variant="subtle"
          loading={props.loading}
          disabled={props.disabled || !dirty}
          onClick={() => props.onSave(normalized)}
        >
          {duplicateFanText(props.locale, 'ticket.saveTarget')}
        </Button>
      </Group>
    </div>
  );
}

function TicketAccountSelectionModal(props: {
  locale: Locale;
  opened: boolean;
  ticket: DesktopValidContactBindableTicketV1 | null;
  candidates: DesktopValidContactPlatformAccountCandidateListResponseV1;
  selectedAccountIds: string[];
  loading: boolean;
  binding: boolean;
  error: string | null;
  theme: DesktopWindowTheme;
  onToggle: (accountId: string, checked: boolean) => void;
  onRefresh: () => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const selectableCount = props.candidates.items.filter((item) => isTicketCandidateSelectableForTicket(props.ticket, item)).length;
  const selectedCount = props.selectedAccountIds.filter((accountId) => {
    const selectedCandidate = props.candidates.items.find((item) => item.platformAccountId === accountId);
    return Boolean(selectedCandidate && isTicketCandidateSelectableForTicket(props.ticket, selectedCandidate));
  }).length;
  const platformName = props.ticket ? validContactPlatformName(props.ticket.platform) : validContactPlatformName('whatsapp');
  const noBindableReasonCandidate = props.candidates.items.find((item) => item.unavailableReason !== 'already_bound');
  const noBindableAccountMessage = !props.error && noBindableReasonCandidate && selectableCount === 0
    ? `${duplicateFanText(props.locale, 'ticket.noBindableAccount')}：${ticketCandidateUnavailableLabel(props.ticket, noBindableReasonCandidate, props.locale)}`
    : '';
  return (
    <ThemedModal
      opened={props.opened}
      onClose={props.onClose}
      title={duplicateFanText(props.locale, 'ticket.selectAccount')}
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
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" gap="sm">
          <div className="duplicate-fan-ticket-account">
            <Text size="sm" fw={600}>{props.ticket?.name || '—'}</Text>
            <Text size="xs" c="dimmed">{duplicateFanText(props.locale, 'ticket.selectAccountLead', { platform: platformName })}</Text>
          </div>
          <Button
            variant="subtle"
            leftSection={<IconRefresh size={15} />}
            loading={props.loading}
            onClick={props.onRefresh}
          >
            {duplicateFanText(props.locale, 'ticket.refresh')}
          </Button>
        </Group>
        {props.error ? <div className="duplicate-fan-status-line" data-tone="danger">{props.error}</div> : null}
        {noBindableAccountMessage ? (
          <div className="duplicate-fan-status-line" data-tone="warning">{noBindableAccountMessage}</div>
        ) : null}
        {props.candidates.items.length ? (
          <div className="duplicate-fan-table-shell" style={{ maxHeight: 360 }}>
            <Table stickyHeader highlightOnHover className="duplicate-fan-table duplicate-fan-ticket-account-table">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th style={{ width: 48 }}>{duplicateFanText(props.locale, 'ticket.select')}</Table.Th>
                  <Table.Th>{duplicateFanText(props.locale, 'ticket.account')}</Table.Th>
                  <Table.Th>{duplicateFanText(props.locale, 'ticket.status')}</Table.Th>
                  <Table.Th>{duplicateFanText(props.locale, 'ticket.ownerTeam')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {props.candidates.items.map((candidate) => {
                  const canSelect = isTicketCandidateSelectableForTicket(props.ticket, candidate);
                  const selected = props.selectedAccountIds.includes(candidate.platformAccountId);
                  const primaryLabel = ticketCandidatePrimaryLabel(candidate);
                  const secondaryLabel = ticketCandidateSecondaryLabel(candidate, props.locale);
                  const unavailableLabel = canSelect ? '' : ticketCandidateUnavailableLabel(props.ticket, candidate, props.locale);
                  return (
                    <Table.Tr
                      key={candidate.platformAccountId}
                      data-selected={selected ? 'true' : undefined}
                      data-disabled={!canSelect ? 'true' : undefined}
                      onClick={() => {
                        if (canSelect && !props.binding) {
                          props.onToggle(candidate.platformAccountId, !selected);
                        }
                      }}
                      style={{ cursor: canSelect && !props.binding ? 'pointer' : undefined }}
                    >
                      <Table.Td onClick={(event) => event.stopPropagation()}>
                        <Checkbox
                          aria-label={primaryLabel}
                          checked={selected}
                          disabled={!canSelect || props.binding}
                          onChange={(event) => props.onToggle(candidate.platformAccountId, event.currentTarget.checked)}
                        />
                      </Table.Td>
                      <Table.Td>
                        <div className="duplicate-fan-cell-main">
                          <strong title={primaryLabel}>{primaryLabel}</strong>
                          <span title={secondaryLabel}>{secondaryLabel}</span>
                        </div>
                      </Table.Td>
                      <Table.Td>
                        {canSelect ? (
                          <Badge variant="light" color={ticketAccountStatusColor(candidate.onlineStatus)}>
                            {ticketAccountStatusLabel(candidate.onlineStatus, props.locale)}
                          </Badge>
                        ) : (
                          <div className="duplicate-fan-ticket-account-unavailable">
                            <Badge variant="light" color="orange">
                              {duplicateFanText(props.locale, 'ticket.notBindable')}
                            </Badge>
                            <Text size="xs" c="dimmed">{unavailableLabel}</Text>
                          </div>
                        )}
                      </Table.Td>
                      <Table.Td title={candidate.teamName || candidate.teamId || undefined}>
                        {ticketCandidateTeamLabel(candidate)}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </div>
        ) : !props.loading ? (
          <div className="duplicate-fan-empty-state">
            <strong>{duplicateFanText(props.locale, 'ticket.accountListEmpty')}</strong>
          </div>
        ) : null}
        <Group justify="flex-end" className="duplicate-fan-import-modal__actions">
          <Button variant="default" disabled={props.binding} onClick={props.onClose}>
            {duplicateFanText(props.locale, 'cancel')}
          </Button>
          <Button
            disabled={selectedCount === 0 || selectableCount === 0}
            loading={props.binding}
            onClick={props.onConfirm}
          >
            {selectedCount > 1
              ? `${duplicateFanText(props.locale, 'ticket.confirmBind')} (${selectedCount})`
              : duplicateFanText(props.locale, 'ticket.confirmBind')}
          </Button>
        </Group>
      </Stack>
    </ThemedModal>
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
        ? duplicateFanText(props.locale, 'status.local')
        : duplicateFanText(props.locale, 'workbenchUnavailable');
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
        <strong>{duplicateFanText(props.locale, 'empty.currentTitle')}</strong>
        <span>{duplicateFanText(props.locale, 'empty.currentLead')}</span>
      </div>
    );
  }
  return (
    <div className="duplicate-fan-table-shell">
      {props.readonly && props.onCopy ? (
        <Group justify="flex-end" className="duplicate-fan-table-tools">
          <Button size="xs" variant="subtle" leftSection={<IconCopy size={14} />} onClick={() => props.onCopy?.(props.items)}>
            {duplicateFanText(props.locale, 'copyRows')}
          </Button>
        </Group>
      ) : null}
      <Table stickyHeader highlightOnHover className="duplicate-fan-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{duplicateFanText(props.locale, 'table.input')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.type')}</Table.Th>
            {props.items.some((item) => item.platform) ? <Table.Th>{duplicateFanText(props.locale, 'table.platform')}</Table.Th> : null}
            <Table.Th>{duplicateFanText(props.locale, 'table.status')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.hits')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.checked')}</Table.Th>
            {!props.readonly ? <Table.Th>{duplicateFanText(props.locale, 'table.action')}</Table.Th> : null}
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
                      {duplicateFanText(props.locale, 'delete')}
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
        <strong>{duplicateFanText(props.locale, 'empty.historyTitle')}</strong>
        <span>{duplicateFanText(props.locale, 'empty.historyLead')}</span>
      </div>
    );
  }
  return (
    <div className="duplicate-fan-table-shell">
      <Table highlightOnHover className="duplicate-fan-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{duplicateFanText(props.locale, 'table.time')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.mode')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.status')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.total')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.clean')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.duplicate')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.failed')}</Table.Th>
            <Table.Th>{duplicateFanText(props.locale, 'table.action')}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {props.batches.map((batch) => (
            <Table.Tr key={batch.batchId} data-selected={props.selectedBatchId === batch.batchId ? 'true' : 'false'}>
              <Table.Td>{formatDateTime(batch.createdAt, props.locale)}</Table.Td>
              <Table.Td>{batch.detectionMode === 'contact' ? duplicateFanText(props.locale, 'contact') : batch.detectionMode}</Table.Td>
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
                    {duplicateFanText(props.locale, 'detail')}
                  </Button>
                  <Button size="xs" variant="subtle" color="red" onClick={() => props.onDelete(batch.batchId)}>
                    {duplicateFanText(props.locale, 'delete')}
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
          <h2>{duplicateFanText(props.locale, 'historyDetail')}</h2>
          <p>{formatDateTime(props.detail.createdAt, props.locale)}</p>
        </div>
        <Group gap="xs">
          <Button size="xs" variant="light" leftSection={<IconCopy size={14} />} onClick={() => props.onCopyClean(cleanItems)}>
            {duplicateFanText(props.locale, 'copyClean')}
          </Button>
          <Button size="xs" variant="light" leftSection={<IconCopy size={14} />} onClick={() => props.onCopyDuplicate(duplicateItems)}>
            {duplicateFanText(props.locale, 'copyDuplicate')}
          </Button>
          <Button size="xs" variant="default" onClick={props.onRestoreAppend}>
            {duplicateFanText(props.locale, 'appendCurrent')}
          </Button>
          <Button size="xs" variant="default" onClick={props.onRestoreReplace}>
            {duplicateFanText(props.locale, 'replaceCurrent')}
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
      title={duplicateFanText(props.locale, 'importTitle')}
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
            label={duplicateFanText(props.locale, 'detectionType')}
            value={props.detectionMode}
            data={props.modeOptions}
            onChange={(value) => props.onDetectionModeChange((value as DesktopDuplicateFanDetectionModeV1 | null) ?? 'contact')}
            classNames={themedSelectClassNames}
            comboboxProps={themedComboboxProps}
            allowDeselect={false}
          />
          {props.needsPlatform ? (
            <Select
              label={duplicateFanText(props.locale, 'table.platform')}
              value={props.platform}
              data={props.platformOptions}
              onChange={(value) => props.onPlatformChange((value as DesktopDuplicateFanPlatformV1 | null) ?? '')}
              classNames={themedSelectClassNames}
              comboboxProps={themedComboboxProps}
              placeholder={duplicateFanText(props.locale, 'selectPlatformPlaceholder')}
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
          placeholder={duplicateFanText(props.locale, 'importPlaceholder')}
          classNames={buildInputClassNames('duplicate-fan-window__textarea-input')}
        />
        <Group gap="xs" className="duplicate-fan-window__stat-row">
          <Badge variant="light" color="gray">{duplicateFanText(props.locale, 'stat.total', { count: props.parseResult.stats.total })}</Badge>
          <Badge variant="light" color="green">{duplicateFanText(props.locale, 'stat.valid', { count: props.parseResult.stats.valid })}</Badge>
          <Badge variant="light" color="yellow">{duplicateFanText(props.locale, 'stat.duplicate', { count: props.parseResult.stats.duplicate })}</Badge>
          <Badge variant="light" color="orange">{duplicateFanText(props.locale, 'stat.ignored', { count: props.parseResult.stats.invalid })}</Badge>
        </Group>
        <Text size="sm" c={props.parseResult.stats.overLimit ? 'orange' : 'dimmed'}>
          {props.parseResult.stats.overLimit
            ? duplicateFanText(props.locale, 'limitText')
            : duplicateFanText(props.locale, 'invalidExcluded')}
        </Text>
        <Group justify="flex-end" className="duplicate-fan-import-modal__actions">
          <Button variant="default" onClick={props.onClose}>
            {duplicateFanText(props.locale, 'cancel')}
          </Button>
          <Button variant="light" disabled={disabled} loading={props.busy} onClick={props.onReplace}>
            {duplicateFanText(props.locale, 'replaceImport')}
          </Button>
          <Button disabled={disabled} loading={props.busy} onClick={props.onAppend}>
            {duplicateFanText(props.locale, 'appendImport')}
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
    document.title = duplicateFanText(locale, 'title');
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
