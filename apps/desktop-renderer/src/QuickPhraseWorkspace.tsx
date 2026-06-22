import { resolveDesktopUiBinaryValue, resolveDesktopUiLocalizedText } from './i18n/locales';
import { type Dispatch, type DragEvent as ReactDragEvent, type SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Group,
  Loader,
  Menu,
  MultiSelect,
  Paper,
  ScrollArea,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
  Tooltip,
  UnstyledButton
} from '@mantine/core';
import {
  IconChevronDown,
  IconChevronRight,
  IconEdit,
  IconFileExport,
  IconFileImport,
  IconFolderPlus,
  IconGripVertical,
  IconHelpCircle,
  IconMessageCircle,
  IconPinned,
  IconPinnedOff,
  IconPhoto,
  IconPlayerPlay,
  IconPlayerStop,
  IconPlus,
  IconVideo,
  IconVolume,
  IconTrash
} from '@tabler/icons-react';
import type {
  CreateQuickPhraseRequestV1,
  QuickPhraseBatchDeleteRequestV1,
  QuickPhraseBatchDeleteResultV1,
  QuickPhraseCapabilitySnapshotV1,
  QuickPhraseCategoryV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseImportRowInputV1,
  QuickPhraseListResponseV1,
  QuickPhrasePinScopeV1,
  QuickPhraseReplyTypeV1,
  QuickPhraseReorderScopeV1,
  QuickPhraseStatusV1,
  QuickPhraseV1
} from '@kt4/contracts';
import { PORT_SOURCE_URLS, type Locale } from './components/shared/platform-port-dialog';
import type { DesktopWindowTheme } from './components/shared/window-appearance';
import {
  ThemedModal,
  themedComboboxProps,
  themedFieldClassNames,
  themedSelectClassNames
} from './components/shared/themed-mantine';
import {
  isQuickPhraseReadable,
  isQuickPhraseWritable,
  normalizeQuickPhraseError,
  quickPhraseClient,
  supportsQuickPhrasePinned,
  supportsQuickPhraseReorder,
  shouldUseQuickPhraseCachedView
} from './quickPhraseClient';

interface QuickPhraseWorkspaceProps {
  locale: Locale;
  platform?: string | null;
  capability?: QuickPhraseCapabilitySnapshotV1 | null;
  theme: DesktopWindowTheme;
  editRequest?: QuickPhraseExternalEditRequest | null;
  onPhraseSaved?: (phrase: QuickPhraseV1) => void;
}

type QuickPhraseCategoryEditorMode = 'idle' | 'create' | 'rename';
type TreeCategoryKey = string;

interface QuickPhraseExternalEditRequest {
  phrase: QuickPhraseV1;
  nonce: number;
}

interface QuickPhraseEditWindowPayload {
  mode?: 'create' | 'edit';
  phrase?: QuickPhraseV1 | null;
  locale: Locale;
  theme?: DesktopWindowTheme;
  platform?: string | null;
  defaultReplyType?: QuickPhraseReplyTypeV1;
  defaultCategoryId?: string;
  defaultTags?: string[];
  defaultPlatformScope?: string[];
  nonce?: number;
}

interface QuickPhraseWindowBridge {
  openQuickPhraseEditWindow(args: QuickPhraseEditWindowPayload): Promise<void>;
  onQuickPhraseSaved(listener: (payload: { phrase: QuickPhraseV1 }) => void): () => void;
}

interface QuickPhraseBatchDeleteDraft {
  mode: 'selected' | 'filter';
  request: QuickPhraseBatchDeleteRequestV1;
  preview: QuickPhraseBatchDeleteResultV1;
  confirmText: string;
}

function getQuickPhraseWindowBridge(): Partial<QuickPhraseWindowBridge> {
  return (window as Window & { kt4Desktop?: Partial<QuickPhraseWindowBridge> }).kt4Desktop ?? {};
}

export interface QuickPhraseDraft {
  replyType: QuickPhraseReplyTypeV1;
  title: string;
  content: string;
  remark: string;
  mediaAssetId: string;
  mediaObjectKey: string;
  mediaMimeType: string;
  mediaFileName: string;
  mediaFileSize: number;
  durationSeconds: number;
  categoryId: string;
  tagsText: string;
  platformScopeText: string;
  variablesText: string;
  status: QuickPhraseStatusV1;
}

interface TreeSection {
  key: TreeCategoryKey;
  category: QuickPhraseCategoryV1 | null;
  label: string;
  phrases: QuickPhraseV1[];
  sortOrder: number;
}

const QUICK_PHRASE_PAGE_LIMIT = 200;
const UNCATEGORIZED_KEY = '__uncategorized__';
const QUICK_PHRASE_PLATFORM_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  messenger: 'Messenger',
  telegram: 'Telegram',
  'telegram-cn': '电报中文版',
  line: 'Line',
  tiktok: 'Tiktok',
  'google-voice': 'Google Voice',
  instagram: 'Instagram',
  skype: 'Skype',
  chatgpt: 'ChatGPT',
  custom: 'Custom'
};
const QUICK_PHRASE_PLATFORM_IDS = Object.keys(PORT_SOURCE_URLS).filter(
  (id) => id !== 'ip-check' && id !== 'group-create'
);
const QUICK_PHRASE_PLATFORM_VALUE_SET = new Set(['all', ...QUICK_PHRASE_PLATFORM_IDS]);
const QUICK_PHRASE_PLATFORM_OPTIONS = [
  { value: 'all', label: '全部平台' },
  ...QUICK_PHRASE_PLATFORM_IDS.map((value) => ({
    value,
    label: QUICK_PHRASE_PLATFORM_LABELS[value] ?? value
  }))
];
const quickPhraseModalClassNames = {
  overlay: 'quick-phrase-modal-overlay',
  content: 'quick-phrase-modal-content',
  header: 'quick-phrase-modal-header',
  title: 'quick-phrase-modal-title',
  close: 'quick-phrase-modal-close',
  body: 'quick-phrase-modal-shell'
};

type QuickPhraseLocalizedText = Parameters<typeof resolveDesktopUiLocalizedText>[1];
type QuickPhraseTextKey =
  | 'capability.enabled'
  | 'capability.readOnly'
  | 'capability.cached'
  | 'capability.disabled'
  | 'capability.uninstalled'
  | 'hint.enabled'
  | 'hint.readOnly'
  | 'hint.degraded'
  | 'hint.uninstalled'
  | 'hint.disabled'
  | 'uncategorized'
  | 'unknownCategory'
  | 'error.required'
  | 'error.noImportRows'
  | 'confirm.deleteCategory'
  | 'confirm.deletePhrase'
  | 'title'
  | 'lead'
  | 'searchPlaceholder'
  | 'status.enabled'
  | 'status.disabled'
  | 'status.all'
  | 'type.all'
  | 'type.text'
  | 'type.image'
  | 'type.voice'
  | 'type.video'
  | 'phraseKind.text'
  | 'phraseKind.image'
  | 'phraseKind.voice'
  | 'phraseKind.video'
  | 'platformExample'
  | 'platformExampleWithValue'
  | 'expandAll'
  | 'collapseAll'
  | 'newCategory'
  | 'import'
  | 'newPhrase'
  | 'newText'
  | 'newImage'
  | 'newVoice'
  | 'newVideo'
  | 'table.nameContent'
  | 'table.type'
  | 'table.platform'
  | 'table.tags'
  | 'table.status'
  | 'table.actions'
  | 'loading'
  | 'itemCount'
  | 'addPhrase'
  | 'edit'
  | 'emptyFilter'
  | 'emptyTitle'
  | 'emptyLead'
  | 'renameCategory'
  | 'categoryName'
  | 'cancel'
  | 'saving'
  | 'save'
  | 'editPhrase'
  | 'phraseTitle'
  | 'autoGenerateTitle'
  | 'titleGenerating'
  | 'titleGenerateEmptyContent'
  | 'titleGenerateRequired'
  | 'titleGenerateFailed'
  | 'replyType'
  | 'content'
  | 'remark'
  | 'selectImage'
  | 'selectVoice'
  | 'selectVideo'
  | 'selectMediaFile'
  | 'replaceMediaFile'
  | 'removeMediaFile'
  | 'mediaUploadHint'
  | 'mediaSelected'
  | 'voiceDuration'
  | 'category'
  | 'platformScope'
  | 'platformScopeDescription'
  | 'variables'
  | 'importPreview'
  | 'summary.total'
  | 'summary.valid'
  | 'summary.duplicate'
  | 'summary.existingDuplicate'
  | 'summary.fileDuplicate'
  | 'summary.error'
  | 'import.noCommit'
  | 'line'
  | 'reason'
  | 'close'
  | 'commitImport';

const QUICK_PHRASE_TEXT: Record<QuickPhraseTextKey, QuickPhraseLocalizedText> = {
  'capability.enabled': {
    'zh-CN': '可用',
    'en-US': 'Enabled',
    'zh-TW': '可用',
    'ja-JP': '利用可能',
    'ko-KR': '사용 가능',
    'th-TH': 'พร้อมใช้',
    'vi-VN': 'Khả dụng',
    'id-ID': 'Aktif',
        'my': 'ရရှိနိုင်ပါသည်။',
'es-ES': 'Disponible',
    'pt-BR': 'Disponível'
  },
  'capability.readOnly': {
    'zh-CN': '只读',
    'en-US': 'Read only',
    'zh-TW': '唯讀',
    'ja-JP': '読み取り専用',
    'ko-KR': '읽기 전용',
    'th-TH': 'อ่านอย่างเดียว',
    'vi-VN': 'Chỉ đọc',
    'id-ID': 'Hanya baca',
        'my': 'ဖတ်ရန်သာ',
'es-ES': 'Solo lectura',
    'pt-BR': 'Somente leitura'
  },
  'capability.cached': {
    'zh-CN': '缓存视图',
    'en-US': 'Cached',
    'zh-TW': '快取視圖',
    'ja-JP': 'キャッシュ',
    'ko-KR': '캐시 보기',
    'th-TH': 'แคช',
    'vi-VN': 'Bản nhớ đệm',
    'id-ID': 'Cache',
        'my': 'သိမ်းဆည်းထားသော မြင်ကွင်း',
'es-ES': 'Caché',
    'pt-BR': 'Cache'
  },
  'capability.disabled': {
    'zh-CN': '已停用',
    'en-US': 'Disabled',
    'zh-TW': '已停用',
    'ja-JP': '無効',
    'ko-KR': '비활성',
    'th-TH': 'ปิดใช้งาน',
    'vi-VN': 'Đã tắt',
    'id-ID': 'Nonaktif',
        'my': 'ပိတ်ထားသည်။',
'es-ES': 'Desactivado',
    'pt-BR': 'Desativado'
  },
  'capability.uninstalled': {
    'zh-CN': '未安装',
    'en-US': 'Uninstalled',
    'zh-TW': '未安裝',
    'ja-JP': '未インストール',
    'ko-KR': '미설치',
    'th-TH': 'ยังไม่ติดตั้ง',
    'vi-VN': 'Chưa cài',
    'id-ID': 'Belum terpasang',
        'my': 'ထည့်သွင်းမထားပါ။',
'es-ES': 'No instalado',
    'pt-BR': 'Não instalado'
  },
  'hint.enabled': {
    'zh-CN': '可以管理个人快捷话术库。',
    'en-US': 'Personal quick phrases are manageable.',
    'zh-TW': '可以管理個人快捷話術庫。',
    'ja-JP': '個人クイック返信を管理できます。',
    'ko-KR': '개인 빠른 답변을 관리할 수 있습니다.',
    'th-TH': 'จัดการคลังคำตอบด่วนส่วนตัวได้',
    'vi-VN': 'Có thể quản lý kho câu trả lời nhanh cá nhân.',
    'id-ID': 'Frasa cepat pribadi dapat dikelola.',
        'my': 'ကိုယ်ပိုင်ဖြတ်လမ်းစာကြည့်တိုက်ကို စီမံခန့်ခွဲနိုင်သည်။',
'es-ES': 'Puedes gestionar respuestas rápidas personales.',
    'pt-BR': 'Você pode gerenciar respostas rápidas pessoais.'
  },
  'hint.readOnly': {
    'zh-CN': '当前为只读状态，可以查询和导出，不能新增、编辑、删除、排序或导入。',
    'en-US': 'Read-only mode. Query and export are available; writes, reorder, and import are blocked.',
    'zh-TW': '目前為唯讀狀態，可以查詢與匯出，不能新增、編輯、刪除、排序或匯入。',
    'ja-JP': '読み取り専用です。検索とエクスポートのみ利用できます。',
    'ko-KR': '읽기 전용입니다. 조회와 내보내기만 사용할 수 있습니다.',
    'th-TH': 'โหมดอ่านอย่างเดียว ค้นหาและส่งออกได้ แต่แก้ไขไม่ได้',
    'vi-VN': 'Chế độ chỉ đọc. Có thể tra cứu và xuất, không thể ghi hoặc nhập.',
    'id-ID': 'Mode hanya baca. Pencarian dan ekspor tersedia; perubahan diblokir.',
        'my': '၎င်းသည် လက်ရှိတွင် ဖတ်ရန်သာဖြစ်ပြီး မေးမြန်းပြီး ထုတ်ယူနိုင်သည်။ ၎င်းကို ထည့်ခြင်း၊ တည်းဖြတ်ခြင်း၊ ဖျက်ခြင်း၊ စီခြင်း သို့မဟုတ် တင်သွင်းခြင်းမပြုနိုင်ပါ။',
'es-ES': 'Modo solo lectura. Puedes consultar y exportar, pero no modificar.',
    'pt-BR': 'Modo somente leitura. Consulta e exportação disponíveis; alterações bloqueadas.'
  },
  'hint.degraded': {
    'zh-CN': '服务暂不可用，当前只展示会话缓存，并禁止写操作。',
    'en-US': 'Service is unavailable. Showing session cache only and blocking writes.',
    'zh-TW': '服務暫不可用，目前只顯示會話快取並禁止寫入。',
    'ja-JP': 'サービスが利用できません。キャッシュ表示のみで書き込みは停止中です。',
    'ko-KR': '서비스를 사용할 수 없어 캐시만 표시하고 쓰기는 차단됩니다.',
    'th-TH': 'บริการไม่พร้อม ใช้ได้เฉพาะแคชและปิดการเขียน',
    'vi-VN': 'Dịch vụ chưa khả dụng, chỉ hiển thị bộ nhớ đệm và chặn ghi.',
    'id-ID': 'Layanan tidak tersedia. Hanya cache sesi yang ditampilkan.',
        'my': 'ဝန်ဆောင်မှုကို ယာယီ မရနိုင်ပါ။ လက်ရှိတွင်၊ session cache ကိုသာပြသထားပြီး လုပ်ဆောင်ချက်များကို ရေးသားခြင်းကို တားမြစ်ထားသည်။',
'es-ES': 'Servicio no disponible. Solo se muestra la caché y se bloquean cambios.',
    'pt-BR': 'Serviço indisponível. Apenas cache da sessão é exibido.'
  },
  'hint.uninstalled': {
    'zh-CN': '快捷话术能力未安装。',
    'en-US': 'Quick phrase capability is not installed.',
    'zh-TW': '快捷話術能力未安裝。',
    'ja-JP': 'クイック返信機能が未インストールです。',
    'ko-KR': '빠른 답변 기능이 설치되지 않았습니다.',
    'th-TH': 'ยังไม่ได้ติดตั้งคำตอบด่วน',
    'vi-VN': 'Chưa cài tính năng câu trả lời nhanh.',
    'id-ID': 'Fitur frasa cepat belum terpasang.',
        'my': 'ဖြတ်လမ်းစကားပြောစွမ်းရည်ကို ထည့်သွင်းမထားပါ။',
'es-ES': 'La función de respuestas rápidas no está instalada.',
    'pt-BR': 'O recurso de respostas rápidas não está instalado.'
  },
  'hint.disabled': {
    'zh-CN': '快捷话术能力已停用。',
    'en-US': 'Quick phrase capability is disabled.',
    'zh-TW': '快捷話術能力已停用。',
    'ja-JP': 'クイック返信機能は無効です。',
    'ko-KR': '빠른 답변 기능이 비활성화되었습니다.',
    'th-TH': 'ปิดใช้งานคำตอบด่วนแล้ว',
    'vi-VN': 'Tính năng câu trả lời nhanh đã tắt.',
    'id-ID': 'Fitur frasa cepat dinonaktifkan.',
        'my': 'ဖြတ်လမ်းစကားပြောစွမ်းရည်ကို ပိတ်ထားသည်။',
'es-ES': 'La función de respuestas rápidas está desactivada.',
    'pt-BR': 'O recurso de respostas rápidas está desativado.'
  },
  uncategorized: {
    'zh-CN': '未分类',
    'en-US': 'Uncategorized',
    'zh-TW': '未分類',
    'ja-JP': '未分類',
    'ko-KR': '미분류',
    'th-TH': 'ไม่จัดหมวดหมู่',
    'vi-VN': 'Chưa phân loại',
    'id-ID': 'Tanpa kategori',
        'my': 'အမျိုးအစားခွဲခြားထားခြင်းမရှိပါ။',
'es-ES': 'Sin categoría',
    'pt-BR': 'Sem categoria'
  },
  unknownCategory: {
    'zh-CN': '未知分类',
    'en-US': 'Unknown Category',
    'zh-TW': '未知分類',
    'ja-JP': '不明な分類',
    'ko-KR': '알 수 없는 분류',
    'th-TH': 'หมวดหมู่ไม่ทราบ',
    'vi-VN': 'Danh mục không rõ',
    'id-ID': 'Kategori tidak dikenal',
        'my': 'အမည်မသိ အမျိုးအစားခွဲခြားခြင်း။',
'es-ES': 'Categoría desconocida',
    'pt-BR': 'Categoria desconhecida'
  },
  'error.required': {
    'zh-CN': '标题和内容不能为空',
    'en-US': 'Title and content are required',
    'zh-TW': '標題和內容不能為空',
    'ja-JP': 'タイトルと内容は必須です',
    'ko-KR': '제목과 내용은 필수입니다',
    'th-TH': 'ต้องมีชื่อและเนื้อหา',
    'vi-VN': 'Cần nhập tiêu đề và nội dung',
    'id-ID': 'Judul dan isi wajib diisi',
        'my': 'ခေါင်းစဉ်နှင့် အကြောင်းအရာကို ဗလာမဖြစ်ရပါ။',
'es-ES': 'Título y contenido son obligatorios',
    'pt-BR': 'Título e conteúdo são obrigatórios'
  },
  'error.noImportRows': {
    'zh-CN': '没有解析到可导入行',
    'en-US': 'No import rows parsed',
    'zh-TW': '沒有解析到可匯入行',
    'ja-JP': 'インポート可能な行がありません',
    'ko-KR': '가져올 행을 찾지 못했습니다',
    'th-TH': 'ไม่พบแถวสำหรับนำเข้า',
    'vi-VN': 'Không có dòng nhập hợp lệ',
    'id-ID': 'Tidak ada baris impor',
        'my': 'တင်သွင်းနိုင်သောစာကြောင်းများကို ခွဲခြမ်းစိတ်ဖြာထားခြင်းမရှိပါ။',
'es-ES': 'No se encontraron filas para importar',
    'pt-BR': 'Nenhuma linha para importar'
  },
  'confirm.deleteCategory': {
    'zh-CN': '确认删除分类「{name}」？分类下的话术会转为未分类。',
    'en-US': 'Delete category "{name}"? Its phrases will become uncategorized.',
    'zh-TW': '確認刪除分類「{name}」？分類下的話術會轉為未分類。',
    'ja-JP': '分類「{name}」を削除しますか？配下の返信は未分類になります。',
    'ko-KR': '분류 "{name}"을 삭제할까요? 포함된 답변은 미분류로 이동합니다.',
    'th-TH': 'ลบหมวดหมู่ "{name}" หรือไม่ คำตอบในนั้นจะย้ายไปไม่จัดหมวดหมู่',
    'vi-VN': 'Xóa danh mục "{name}"? Các câu trả lời sẽ chuyển sang chưa phân loại.',
    'id-ID': 'Hapus kategori "{name}"? Frasa di dalamnya menjadi tanpa kategori.',
        'my': 'အမျိုးအစား "{name}" ကို ဖျက်ရန် အတည်ပြုမလား။ အမျိုးအစားခွဲခြားမှုအောက်ရှိ စကားလုံးများကို အမျိုးအစားခွဲမထားသောအဖြစ်သို့ ပြောင်းလဲသွားပါမည်။',
'es-ES': '¿Eliminar la categoría "{name}"? Sus frases pasarán a sin categoría.',
    'pt-BR': 'Excluir a categoria "{name}"? As frases ficarão sem categoria.'
  },
  'confirm.deletePhrase': {
    'zh-CN': '确认删除「{name}」？',
    'en-US': 'Delete "{name}"?',
    'zh-TW': '確認刪除「{name}」？',
    'ja-JP': '「{name}」を削除しますか？',
    'ko-KR': '"{name}"을 삭제할까요?',
    'th-TH': 'ลบ "{name}" หรือไม่',
    'vi-VN': 'Xóa "{name}"?',
    'id-ID': 'Hapus "{name}"?',
        'my': '"{name}" ကို ဖျက်ရန် အတည်ပြုမလား။',
'es-ES': '¿Eliminar "{name}"?',
    'pt-BR': 'Excluir "{name}"?'
  },
  title: {
    'zh-CN': '快捷话术管理',
    'en-US': 'Quick Phrases',
    'zh-TW': '快捷話術管理',
    'ja-JP': 'クイック返信',
    'ko-KR': '빠른 답변',
    'th-TH': 'คำตอบด่วน',
    'vi-VN': 'Câu trả lời nhanh',
    'id-ID': 'Frasa cepat',
        'my': 'လျင်မြန်သောစကားပြောစီမံခန့်ခွဲမှု',
'es-ES': 'Respuestas rápidas',
    'pt-BR': 'Respostas rápidas'
  },
  lead: {
    'zh-CN': '以树列表管理个人话术库、分类、导入导出和平台适用范围。',
    'en-US': 'Manage personal phrases, categories, imports, exports, and platform scope in a tree list.',
    'zh-TW': '以樹狀列表管理個人話術庫、分類、匯入匯出和平台適用範圍。',
    'ja-JP': 'ツリー一覧で個人返信、分類、インポート、エクスポート、平台範囲を管理します。',
    'ko-KR': '트리 목록에서 개인 답변, 분류, 가져오기, 내보내기, 플랫폼 범위를 관리합니다.',
    'th-TH': 'จัดการคำตอบส่วนตัว หมวดหมู่ นำเข้า ส่งออก และขอบเขตแพลตฟอร์มในรายการแบบต้นไม้',
    'vi-VN': 'Quản lý câu trả lời cá nhân, danh mục, nhập, xuất và phạm vi nền tảng trong dạng cây.',
    'id-ID': 'Kelola frasa pribadi, kategori, impor, ekspor, dan cakupan platform dalam daftar pohon.',
        'my': 'ကိုယ်ပိုင်ဝေါဟာရစာကြည့်တိုက်၊ အမျိုးအစားခွဲခြင်း၊ တင်သွင်းခြင်းနှင့် ထုတ်ယူခြင်းနှင့် သစ်ပင်စာရင်းဖြင့် ပလပ်ဖောင်းအပလီကေးရှင်းနယ်ပယ်ကို စီမံခန့်ခွဲပါ။',
'es-ES': 'Gestiona frases personales, categorías, importación, exportación y alcance de plataforma en árbol.',
    'pt-BR': 'Gerencie frases pessoais, categorias, importação, exportação e escopo de plataforma em árvore.'
  },
  searchPlaceholder: {
    'zh-CN': '搜索标题、内容或标签',
    'en-US': 'Search title, content, or tags',
    'zh-TW': '搜尋標題、內容或標籤',
    'ja-JP': 'タイトル、内容、タグを検索',
    'ko-KR': '제목, 내용 또는 태그 검색',
    'th-TH': 'ค้นหาชื่อ เนื้อหา หรือแท็ก',
    'vi-VN': 'Tìm tiêu đề, nội dung hoặc thẻ',
    'id-ID': 'Cari judul, isi, atau tag',
        'my': 'ခေါင်းစဉ်၊ အကြောင်းအရာ သို့မဟုတ် တဂ်များကို ရှာဖွေပါ။',
'es-ES': 'Buscar título, contenido o etiquetas',
    'pt-BR': 'Buscar título, conteúdo ou tags'
  },
  'status.enabled': {
    'zh-CN': '启用',
    'en-US': 'Enabled',
    'zh-TW': '啟用',
    'ja-JP': '有効',
    'ko-KR': '사용',
    'th-TH': 'เปิดใช้',
    'vi-VN': 'Bật',
    'id-ID': 'Aktif',
        'my': 'ဖွင့်ပါ။',
'es-ES': 'Activo',
    'pt-BR': 'Ativo'
  },
  'status.disabled': {
    'zh-CN': '停用',
    'en-US': 'Disabled',
    'zh-TW': '停用',
    'ja-JP': '無効',
    'ko-KR': '비활성',
    'th-TH': 'ปิดใช้',
    'vi-VN': 'Tắt',
    'id-ID': 'Nonaktif',
        'my': 'ပိတ်လိုက်ပါ။',
'es-ES': 'Inactivo',
    'pt-BR': 'Inativo'
  },
  'status.all': {
    'zh-CN': '全部状态',
    'en-US': 'All statuses',
    'zh-TW': '全部狀態',
    'ja-JP': 'すべての状態',
    'ko-KR': '전체 상태',
    'th-TH': 'ทุกสถานะ',
    'vi-VN': 'Tất cả trạng thái',
    'id-ID': 'Semua status',
        'my': 'အခြေအနေအားလုံး',
'es-ES': 'Todos los estados',
    'pt-BR': 'Todos os status'
  },
  'type.all': {
    'zh-CN': '全部类型',
    'en-US': 'All types',
    'zh-TW': '全部類型',
    'ja-JP': 'すべての種類',
    'ko-KR': '전체 유형',
    'th-TH': 'ทุกประเภท',
    'vi-VN': 'Tất cả loại',
    'id-ID': 'Semua tipe',
        'my': 'အမျိုးအစားအားလုံး',
'es-ES': 'Todos los tipos',
    'pt-BR': 'Todos os tipos'
  },
  'type.text': {
    'zh-CN': '话术',
    'en-US': 'Text',
    'zh-TW': '話術',
    'ja-JP': 'テキスト',
    'ko-KR': '문구',
    'th-TH': 'ข้อความ',
    'vi-VN': 'Văn bản',
    'id-ID': 'Teks',
        'my': 'စကားပြောစွမ်းရည်',
'es-ES': 'Texto',
    'pt-BR': 'Texto'
  },
  'type.image': {
    'zh-CN': '图片',
    'en-US': 'Image',
    'zh-TW': '圖片',
    'ja-JP': '画像',
    'ko-KR': '이미지',
    'th-TH': 'รูปภาพ',
    'vi-VN': 'Hình ảnh',
    'id-ID': 'Gambar',
        'my': 'ပုံ',
'es-ES': 'Imagen',
    'pt-BR': 'Imagem'
  },
  'type.voice': {
    'zh-CN': '语音',
    'en-US': 'Voice',
    'zh-TW': '語音',
    'ja-JP': '音声',
    'ko-KR': '음성',
    'th-TH': 'เสียง',
    'vi-VN': 'Giọng nói',
    'id-ID': 'Suara',
        'my': 'အသံ',
'es-ES': 'Voz',
    'pt-BR': 'Voz'
  },
  'type.video': {
    'zh-CN': '视频',
    'en-US': 'Video',
    'zh-TW': '影片',
    'ja-JP': '動画',
    'ko-KR': '동영상',
    'th-TH': 'วิดีโอ',
    'vi-VN': 'Video',
    'id-ID': 'Video',
        'my': 'ဗီဒီယို',
'es-ES': 'Vídeo',
    'pt-BR': 'Vídeo'
  },
  'phraseKind.text': {
    'zh-CN': '话术',
    'en-US': 'Text phrase',
    'zh-TW': '話術',
    'ja-JP': 'テキスト返信',
    'ko-KR': '문구 답변',
    'th-TH': 'ข้อความตอบกลับ',
    'vi-VN': 'Câu văn bản',
    'id-ID': 'Frasa teks',
        'my': 'စာသား စကားလုံး',
'es-ES': 'Frase de texto',
    'pt-BR': 'Frase de texto'
  },
  'phraseKind.image': {
    'zh-CN': '图片话术',
    'en-US': 'Image phrase',
    'zh-TW': '圖片話術',
    'ja-JP': '画像返信',
    'ko-KR': '이미지 답변',
    'th-TH': 'คำตอบรูปภาพ',
    'vi-VN': 'Câu hình ảnh',
    'id-ID': 'Frasa gambar',
        'my': 'ပုံ စကားလုံး',
'es-ES': 'Frase con imagen',
    'pt-BR': 'Frase com imagem'
  },
  'phraseKind.voice': {
    'zh-CN': '语音话术',
    'en-US': 'Voice phrase',
    'zh-TW': '語音話術',
    'ja-JP': '音声返信',
    'ko-KR': '음성 답변',
    'th-TH': 'คำตอบเสียง',
    'vi-VN': 'Câu thoại',
    'id-ID': 'Frasa suara',
        'my': 'အသံ စကားလုံး',
'es-ES': 'Frase de voz',
    'pt-BR': 'Frase de voz'
  },
  'phraseKind.video': {
    'zh-CN': '视频话术',
    'en-US': 'Video phrase',
    'zh-TW': '影片話術',
    'ja-JP': '動画返信',
    'ko-KR': '동영상 답변',
    'th-TH': 'คำตอบวิดีโอ',
    'vi-VN': 'Câu video',
    'id-ID': 'Frasa video',
        'my': 'ဗီဒီယို စကားလုံး',
'es-ES': 'Frase con vídeo',
    'pt-BR': 'Frase com vídeo'
  },
  platformExample: {
    'zh-CN': '平台范围，例如 telegram',
    'en-US': 'Platform, e.g. telegram',
    'zh-TW': '平台範圍，例如 telegram',
    'ja-JP': '平台範囲、例：telegram',
    'ko-KR': '플랫폼 범위, 예: telegram',
    'th-TH': 'แพลตฟอร์ม เช่น telegram',
    'vi-VN': 'Nền tảng, ví dụ telegram',
    'id-ID': 'Platform, mis. telegram',
        'my': 'ပလပ်ဖောင်းနယ်ပယ်၊ ဥပမာ၊ ကြေးနန်းစာ',
'es-ES': 'Plataforma, p. ej. telegram',
    'pt-BR': 'Plataforma, ex. telegram'
  },
  platformExampleWithValue: {
    'zh-CN': '平台范围，例如 {platform}',
    'en-US': 'Platform, e.g. {platform}',
    'zh-TW': '平台範圍，例如 {platform}',
    'ja-JP': '平台範囲、例：{platform}',
    'ko-KR': '플랫폼 범위, 예: {platform}',
    'th-TH': 'แพลตฟอร์ม เช่น {platform}',
    'vi-VN': 'Nền tảng, ví dụ {platform}',
    'id-ID': 'Platform, mis. {platform}',
        'my': 'ပလပ်ဖောင်း အပိုင်းအခြား၊ ဥပမာ {platform}',
'es-ES': 'Plataforma, p. ej. {platform}',
    'pt-BR': 'Plataforma, ex. {platform}'
  },
  expandAll: {
    'zh-CN': '展开全部',
    'en-US': 'Expand',
    'zh-TW': '展開全部',
    'ja-JP': 'すべて展開',
    'ko-KR': '전체 펼치기',
    'th-TH': 'ขยายทั้งหมด',
    'vi-VN': 'Mở rộng',
    'id-ID': 'Buka semua',
        'my': 'အားလုံးကိုချဲ့ပါ။',
'es-ES': 'Expandir',
    'pt-BR': 'Expandir'
  },
  collapseAll: {
    'zh-CN': '收起全部',
    'en-US': 'Collapse',
    'zh-TW': '收起全部',
    'ja-JP': 'すべて折りたたむ',
    'ko-KR': '전체 접기',
    'th-TH': 'ย่อทั้งหมด',
    'vi-VN': 'Thu gọn',
    'id-ID': 'Tutup semua',
        'my': 'အားလုံးကို ခေါက်သိမ်းပါ။',
'es-ES': 'Contraer',
    'pt-BR': 'Recolher'
  },
  newCategory: {
    'zh-CN': '新增分类',
    'en-US': 'New Category',
    'zh-TW': '新增分類',
    'ja-JP': '新規分類',
    'ko-KR': '분류 추가',
    'th-TH': 'เพิ่มหมวดหมู่',
    'vi-VN': 'Danh mục mới',
    'id-ID': 'Kategori baru',
        'my': 'အမျိုးအစားအသစ်ထည့်ပါ။',
'es-ES': 'Nueva categoría',
    'pt-BR': 'Nova categoria'
  },
  import: {
    'zh-CN': '导入',
    'en-US': 'Import',
    'zh-TW': '匯入',
    'ja-JP': 'インポート',
    'ko-KR': '가져오기',
    'th-TH': 'นำเข้า',
    'vi-VN': 'Nhập',
    'id-ID': 'Impor',
        'my': 'တင်သွင်းခြင်း။',
'es-ES': 'Importar',
    'pt-BR': 'Importar'
  },
  newPhrase: {
    'zh-CN': '新增话术',
    'en-US': 'New Phrase',
    'zh-TW': '新增話術',
    'ja-JP': '新規返信',
    'ko-KR': '답변 추가',
    'th-TH': 'เพิ่มคำตอบ',
    'vi-VN': 'Câu mới',
    'id-ID': 'Frasa baru',
        'my': 'စကားလုံးအသစ်ထည့်ပါ။',
'es-ES': 'Nueva frase',
    'pt-BR': 'Nova frase'
  },
  newText: {
    'zh-CN': '新增话术',
    'en-US': 'New Text',
    'zh-TW': '新增話術',
    'ja-JP': '新規テキスト',
    'ko-KR': '문구 추가',
    'th-TH': 'เพิ่มข้อความ',
    'vi-VN': 'Thêm văn bản',
    'id-ID': 'Teks baru',
        'my': 'စကားလုံးအသစ်ထည့်ပါ။',
'es-ES': 'Nuevo texto',
    'pt-BR': 'Novo texto'
  },
  newImage: {
    'zh-CN': '新增图片',
    'en-US': 'New Image',
    'zh-TW': '新增圖片',
    'ja-JP': '新規画像',
    'ko-KR': '이미지 추가',
    'th-TH': 'เพิ่มรูปภาพ',
    'vi-VN': 'Thêm ảnh',
    'id-ID': 'Gambar baru',
        'my': 'ပုံထည့်ပါ။',
'es-ES': 'Nueva imagen',
    'pt-BR': 'Nova imagem'
  },
  newVoice: {
    'zh-CN': '新增语音',
    'en-US': 'New Voice',
    'zh-TW': '新增語音',
    'ja-JP': '新規音声',
    'ko-KR': '음성 추가',
    'th-TH': 'เพิ่มเสียง',
    'vi-VN': 'Thêm thoại',
    'id-ID': 'Suara baru',
        'my': 'အသံထည့်ပါ။',
'es-ES': 'Nueva voz',
    'pt-BR': 'Nova voz'
  },
  newVideo: {
    'zh-CN': '新增视频',
    'en-US': 'New Video',
    'zh-TW': '新增影片',
    'ja-JP': '新規動画',
    'ko-KR': '동영상 추가',
    'th-TH': 'เพิ่มวิดีโอ',
    'vi-VN': 'Thêm video',
    'id-ID': 'Video baru',
        'my': 'ဗီဒီယိုထည့်ပါ။',
'es-ES': 'Nuevo vídeo',
    'pt-BR': 'Novo vídeo'
  },
  'table.nameContent': {
    'zh-CN': '名称 / 内容',
    'en-US': 'Name / Content',
    'zh-TW': '名稱 / 內容',
    'ja-JP': '名前 / 内容',
    'ko-KR': '이름 / 내용',
    'th-TH': 'ชื่อ / เนื้อหา',
    'vi-VN': 'Tên / Nội dung',
    'id-ID': 'Nama / Isi',
        'my': 'အမည်/အကြောင်းအရာ',
'es-ES': 'Nombre / Contenido',
    'pt-BR': 'Nome / Conteúdo'
  },
  'table.type': {
    'zh-CN': '类型',
    'en-US': 'Type',
    'zh-TW': '類型',
    'ja-JP': '種類',
    'ko-KR': '유형',
    'th-TH': 'ประเภท',
    'vi-VN': 'Loại',
    'id-ID': 'Tipe',
        'my': 'အမျိုးအစား',
'es-ES': 'Tipo',
    'pt-BR': 'Tipo'
  },
  'table.platform': {
    'zh-CN': '平台',
    'en-US': 'Platform',
    'zh-TW': '平台',
    'ja-JP': '平台',
    'ko-KR': '플랫폼',
    'th-TH': 'แพลตฟอร์ม',
    'vi-VN': 'Nền tảng',
    'id-ID': 'Platform',
        'my': 'ပလက်ဖောင်း',
'es-ES': 'Plataforma',
    'pt-BR': 'Plataforma'
  },
  'table.tags': {
    'zh-CN': '标签',
    'en-US': 'Tags',
    'zh-TW': '標籤',
    'ja-JP': 'タグ',
    'ko-KR': '태그',
    'th-TH': 'แท็ก',
    'vi-VN': 'Thẻ',
    'id-ID': 'Tag',
        'my': 'တံဆိပ်',
'es-ES': 'Etiquetas',
    'pt-BR': 'Tags'
  },
  'table.status': {
    'zh-CN': '状态',
    'en-US': 'Status',
    'zh-TW': '狀態',
    'ja-JP': '状態',
    'ko-KR': '상태',
    'th-TH': 'สถานะ',
    'vi-VN': 'Trạng thái',
    'id-ID': 'Status',
        'my': 'ပြည်နယ်',
'es-ES': 'Estado',
    'pt-BR': 'Status'
  },
  'table.actions': {
    'zh-CN': '操作',
    'en-US': 'Actions',
    'zh-TW': '操作',
    'ja-JP': '操作',
    'ko-KR': '작업',
    'th-TH': 'การทำงาน',
    'vi-VN': 'Thao tác',
    'id-ID': 'Aksi',
        'my': 'လည်ပတ်',
'es-ES': 'Acciones',
    'pt-BR': 'Ações'
  },
  loading: {
    'zh-CN': '正在加载快捷话术…',
    'en-US': 'Loading quick phrases...',
    'zh-TW': '正在載入快捷話術…',
    'ja-JP': 'クイック返信を読み込み中…',
    'ko-KR': '빠른 답변을 불러오는 중…',
    'th-TH': 'กำลังโหลดคำตอบด่วน...',
    'vi-VN': 'Đang tải câu trả lời nhanh...',
    'id-ID': 'Memuat frasa cepat...',
        'my': 'ဖြတ်လမ်းလင့်ခ်များကို ဖွင့်နေသည်...',
'es-ES': 'Cargando respuestas rápidas...',
    'pt-BR': 'Carregando respostas rápidas...'
  },
  itemCount: {
    'zh-CN': '{count} 条',
    'en-US': '{count} items',
    'zh-TW': '{count} 條',
    'ja-JP': '{count} 件',
    'ko-KR': '{count}개',
    'th-TH': '{count} รายการ',
    'vi-VN': '{count} mục',
    'id-ID': '{count} item',
        'my': '{count} ပစ္စည်းများ',
'es-ES': '{count} elementos',
    'pt-BR': '{count} itens'
  },
  addPhrase: {
    'zh-CN': '新增话术',
    'en-US': 'Add Phrase',
    'zh-TW': '新增話術',
    'ja-JP': '返信を追加',
    'ko-KR': '답변 추가',
    'th-TH': 'เพิ่มคำตอบ',
    'vi-VN': 'Thêm câu',
    'id-ID': 'Tambah frasa',
        'my': 'စကားလုံးအသစ်ထည့်ပါ။',
'es-ES': 'Añadir frase',
    'pt-BR': 'Adicionar frase'
  },
  edit: {
    'zh-CN': '编辑',
    'en-US': 'Edit',
    'zh-TW': '編輯',
    'ja-JP': '編集',
    'ko-KR': '편집',
    'th-TH': 'แก้ไข',
    'vi-VN': 'Sửa',
    'id-ID': 'Edit',
        'my': 'တည်းဖြတ်ပါ။',
'es-ES': 'Editar',
    'pt-BR': 'Editar'
  },
  emptyFilter: {
    'zh-CN': '当前筛选下没有话术。',
    'en-US': 'No phrases match the current filters.',
    'zh-TW': '目前篩選下沒有話術。',
    'ja-JP': '現在の条件に一致する返信はありません。',
    'ko-KR': '현재 필터에 맞는 답변이 없습니다.',
    'th-TH': 'ไม่มีคำตอบตามตัวกรองปัจจุบัน',
    'vi-VN': 'Không có câu nào khớp bộ lọc.',
    'id-ID': 'Tidak ada frasa untuk filter ini.',
        'my': 'လက်ရှိ စစ်ထုတ်မှုအောက်တွင် စကားလုံးများ မရှိပါ။',
'es-ES': 'No hay frases para los filtros actuales.',
    'pt-BR': 'Nenhuma frase corresponde aos filtros.'
  },
  emptyTitle: {
    'zh-CN': '暂无话术',
    'en-US': 'No phrases yet',
    'zh-TW': '暫無話術',
    'ja-JP': '返信はまだありません',
    'ko-KR': '아직 답변이 없습니다',
    'th-TH': 'ยังไม่มีคำตอบ',
    'vi-VN': 'Chưa có câu trả lời',
    'id-ID': 'Belum ada frasa',
        'my': 'စကားလုံးမရှိသေး',
'es-ES': 'Aún no hay frases',
    'pt-BR': 'Ainda não há frases'
  },
  emptyLead: {
    'zh-CN': '可以新增话术或导入 CSV/JSON。',
    'en-US': 'Create a phrase or import CSV/JSON.',
    'zh-TW': '可以新增話術或匯入 CSV/JSON。',
    'ja-JP': '返信を作成するか CSV/JSON をインポートしてください。',
    'ko-KR': '답변을 만들거나 CSV/JSON을 가져오세요.',
    'th-TH': 'สร้างคำตอบหรือนำเข้า CSV/JSON',
    'vi-VN': 'Tạo câu trả lời hoặc nhập CSV/JSON.',
    'id-ID': 'Buat frasa atau impor CSV/JSON.',
        'my': 'စကားလုံးအသစ်များ ထည့်နိုင်သည် သို့မဟုတ် CSV/JSON ကို တင်သွင်းနိုင်သည်။',
'es-ES': 'Crea una frase o importa CSV/JSON.',
    'pt-BR': 'Crie uma frase ou importe CSV/JSON.'
  },
  renameCategory: {
    'zh-CN': '重命名分类',
    'en-US': 'Rename Category',
    'zh-TW': '重新命名分類',
    'ja-JP': '分類名を変更',
    'ko-KR': '분류 이름 변경',
    'th-TH': 'เปลี่ยนชื่อหมวดหมู่',
    'vi-VN': 'Đổi tên danh mục',
    'id-ID': 'Ganti nama kategori',
        'my': 'အမျိုးအစားအမည်ပြောင်းပါ။',
'es-ES': 'Renombrar categoría',
    'pt-BR': 'Renomear categoria'
  },
  categoryName: {
    'zh-CN': '分类名称',
    'en-US': 'Category name',
    'zh-TW': '分類名稱',
    'ja-JP': '分類名',
    'ko-KR': '분류 이름',
    'th-TH': 'ชื่อหมวดหมู่',
    'vi-VN': 'Tên danh mục',
    'id-ID': 'Nama kategori',
        'my': 'အမျိုးအစားအမည်',
'es-ES': 'Nombre de categoría',
    'pt-BR': 'Nome da categoria'
  },
  cancel: {
    'zh-CN': '取消',
    'en-US': 'Cancel',
    'zh-TW': '取消',
    'ja-JP': 'キャンセル',
    'ko-KR': '취소',
    'th-TH': 'ยกเลิก',
    'vi-VN': 'Hủy',
    'id-ID': 'Batal',
        'my': 'မလုပ်တော့',
'es-ES': 'Cancelar',
    'pt-BR': 'Cancelar'
  },
  saving: {
    'zh-CN': '保存中…',
    'en-US': 'Saving...',
    'zh-TW': '儲存中…',
    'ja-JP': '保存中…',
    'ko-KR': '저장 중…',
    'th-TH': 'กำลังบันทึก...',
    'vi-VN': 'Đang lưu...',
    'id-ID': 'Menyimpan...',
        'my': 'သိမ်းဆည်းနေသည်...',
'es-ES': 'Guardando...',
    'pt-BR': 'Salvando...'
  },
  save: {
    'zh-CN': '保存',
    'en-US': 'Save',
    'zh-TW': '儲存',
    'ja-JP': '保存',
    'ko-KR': '저장',
    'th-TH': 'บันทึก',
    'vi-VN': 'Lưu',
    'id-ID': 'Simpan',
        'my': 'ကယ်တင်ပါ။',
'es-ES': 'Guardar',
    'pt-BR': 'Salvar'
  },
  editPhrase: {
    'zh-CN': '编辑话术',
    'en-US': 'Edit Phrase',
    'zh-TW': '編輯話術',
    'ja-JP': '返信を編集',
    'ko-KR': '답변 편집',
    'th-TH': 'แก้ไขคำตอบ',
    'vi-VN': 'Sửa câu trả lời',
    'id-ID': 'Edit frasa',
        'my': 'တည်းဖြတ်ခြင်းအတတ်ပညာ',
'es-ES': 'Editar frase',
    'pt-BR': 'Editar frase'
  },
  phraseTitle: {
    'zh-CN': '标题',
    'en-US': 'Title',
    'zh-TW': '標題',
    'ja-JP': 'タイトル',
    'ko-KR': '제목',
    'th-TH': 'ชื่อ',
    'vi-VN': 'Tiêu đề',
    'id-ID': 'Judul',
        'my': 'ခေါင်းစဉ်',
'es-ES': 'Título',
    'pt-BR': 'Título'
  },
  autoGenerateTitle: {
    'zh-CN': '根据内容自动生成',
    'en-US': 'Auto generate from content',
    'zh-TW': '根據內容自動產生',
    'ja-JP': '内容から自動生成',
    'ko-KR': '내용으로 자동 생성',
    'th-TH': 'สร้างจากเนื้อหาอัตโนมัติ',
    'vi-VN': 'Tự tạo từ nội dung',
    'id-ID': 'Buat otomatis dari isi',
    'my': 'အကြောင်းအရာမှ အလိုအလျောက် ဖန်တီး',
    'es-ES': 'Generar desde contenido',
    'pt-BR': 'Gerar pelo conteúdo'
  },
  titleGenerating: {
    'zh-CN': '标题生成中…',
    'en-US': 'Generating title...',
    'zh-TW': '標題產生中…',
    'ja-JP': 'タイトル生成中…',
    'ko-KR': '제목 생성 중...',
    'th-TH': 'กำลังสร้างชื่อ...',
    'vi-VN': 'Đang tạo tiêu đề...',
    'id-ID': 'Membuat judul...',
    'my': 'ခေါင်းစဉ် ဖန်တီးနေသည်...',
    'es-ES': 'Generando título...',
    'pt-BR': 'Gerando título...'
  },
  titleGenerateEmptyContent: {
    'zh-CN': '请先填写内容，再自动生成标题',
    'en-US': 'Enter content before generating the title.',
    'zh-TW': '請先填寫內容，再自動產生標題',
    'ja-JP': '先に内容を入力してください',
    'ko-KR': '먼저 내용을 입력하세요',
    'th-TH': 'กรอกเนื้อหาก่อนสร้างชื่อ',
    'vi-VN': 'Nhập nội dung trước khi tạo tiêu đề.',
    'id-ID': 'Isi konten sebelum membuat judul.',
    'my': 'ခေါင်းစဉ်မဖန်တီးမီ အကြောင်းအရာ ဖြည့်ပါ။',
    'es-ES': 'Ingresa contenido antes de generar el título.',
    'pt-BR': 'Informe o conteúdo antes de gerar o título.'
  },
  titleGenerateRequired: {
    'zh-CN': '已启用自动生成标题，请先生成标题后再保存',
    'en-US': 'Auto title is enabled. Generate a title before saving.',
    'zh-TW': '已啟用自動產生標題，請先產生標題後再儲存',
    'ja-JP': '自動タイトルが有効です。保存前に生成してください',
    'ko-KR': '자동 제목이 켜져 있습니다. 저장 전 생성하세요',
    'th-TH': 'เปิดสร้างชื่ออัตโนมัติแล้ว โปรดสร้างชื่อก่อนบันทึก',
    'vi-VN': 'Đã bật tự tạo tiêu đề. Hãy tạo tiêu đề trước khi lưu.',
    'id-ID': 'Judul otomatis aktif. Buat judul sebelum menyimpan.',
    'my': 'အလိုအလျောက် ခေါင်းစဉ်ကို ဖွင့်ထားသည်။ သိမ်းမီ ခေါင်းစဉ် ဖန်တီးပါ။',
    'es-ES': 'El título automático está activo. Genéralo antes de guardar.',
    'pt-BR': 'Título automático ativo. Gere o título antes de salvar.'
  },
  titleGenerateFailed: {
    'zh-CN': '标题生成失败，请稍后重试或取消自动生成',
    'en-US': 'Title generation failed. Retry later or turn off auto title.',
    'zh-TW': '標題產生失敗，請稍後重試或取消自動產生',
    'ja-JP': 'タイトル生成に失敗しました。後で再試行するか自動生成を解除してください',
    'ko-KR': '제목 생성에 실패했습니다. 나중에 다시 시도하거나 자동 생성을 끄세요',
    'th-TH': 'สร้างชื่อไม่สำเร็จ โปรดลองใหม่หรือปิดอัตโนมัติ',
    'vi-VN': 'Tạo tiêu đề thất bại. Thử lại sau hoặc tắt tự động.',
    'id-ID': 'Gagal membuat judul. Coba lagi atau matikan otomatis.',
    'my': 'ခေါင်းစဉ် ဖန်တီးမအောင်မြင်ပါ။ နောက်မှ ထပ်စမ်းပါ သို့မဟုတ် အလိုအလျောက်ကို ပိတ်ပါ။',
    'es-ES': 'No se pudo generar el título. Reintenta o desactiva la opción.',
    'pt-BR': 'Falha ao gerar título. Tente depois ou desative a opção.'
  },
  replyType: {
    'zh-CN': '类型',
    'en-US': 'Type',
    'zh-TW': '類型',
    'ja-JP': '種類',
    'ko-KR': '유형',
    'th-TH': 'ประเภท',
    'vi-VN': 'Loại',
    'id-ID': 'Tipe',
        'my': 'အမျိုးအစား',
'es-ES': 'Tipo',
    'pt-BR': 'Tipo'
  },
  content: {
    'zh-CN': '内容',
    'en-US': 'Content',
    'zh-TW': '內容',
    'ja-JP': '内容',
    'ko-KR': '내용',
    'th-TH': 'เนื้อหา',
    'vi-VN': 'Nội dung',
    'id-ID': 'Isi',
        'my': 'အကြောင်းအရာ',
'es-ES': 'Contenido',
    'pt-BR': 'Conteúdo'
  },
  remark: {
    'zh-CN': '备注',
    'en-US': 'Remark',
    'zh-TW': '備註',
    'ja-JP': 'メモ',
    'ko-KR': '비고',
    'th-TH': 'หมายเหตุ',
    'vi-VN': 'Ghi chú',
    'id-ID': 'Catatan',
        'my': 'မှတ်ချက်',
'es-ES': 'Nota',
    'pt-BR': 'Observação'
  },
  selectImage: {
    'zh-CN': '选择图片',
    'en-US': 'Select image',
    'zh-TW': '選擇圖片',
    'ja-JP': '画像を選択',
    'ko-KR': '이미지 선택',
    'th-TH': 'เลือกรูปภาพ',
    'vi-VN': 'Chọn ảnh',
    'id-ID': 'Pilih gambar',
        'my': 'ပုံရွေးပါ။',
'es-ES': 'Elegir imagen',
    'pt-BR': 'Selecionar imagem'
  },
  selectVoice: {
    'zh-CN': '选择语音',
    'en-US': 'Select audio',
    'zh-TW': '選擇語音',
    'ja-JP': '音声を選択',
    'ko-KR': '음성 선택',
    'th-TH': 'เลือกเสียง',
    'vi-VN': 'Chọn âm thanh',
    'id-ID': 'Pilih audio',
        'my': 'အသံကို ရွေးချယ်ပါ။',
'es-ES': 'Elegir audio',
    'pt-BR': 'Selecionar áudio'
  },
  selectVideo: {
    'zh-CN': '选择视频',
    'en-US': 'Select video',
    'zh-TW': '選擇影片',
    'ja-JP': '動画を選択',
    'ko-KR': '동영상 선택',
    'th-TH': 'เลือกวิดีโอ',
    'vi-VN': 'Chọn video',
    'id-ID': 'Pilih video',
        'my': 'ဗီဒီယိုရွေးပါ',
'es-ES': 'Elegir vídeo',
    'pt-BR': 'Selecionar vídeo'
  },
  selectMediaFile: {
    'zh-CN': '选择文件',
    'en-US': 'Select file',
    'zh-TW': '選擇檔案',
    'ja-JP': 'ファイルを選択',
    'ko-KR': '파일 선택',
    'th-TH': 'เลือกไฟล์',
    'vi-VN': 'Chọn tệp',
    'id-ID': 'Pilih file',
        'my': 'ဖိုင်ရွေးပါ',
'es-ES': 'Seleccionar archivo',
    'pt-BR': 'Selecionar arquivo'
  },
  replaceMediaFile: {
    'zh-CN': '更换文件',
    'en-US': 'Replace file',
    'zh-TW': '更換檔案',
    'ja-JP': 'ファイルを変更',
    'ko-KR': '파일 교체',
    'th-TH': 'เปลี่ยนไฟล์',
    'vi-VN': 'Đổi tệp',
    'id-ID': 'Ganti file',
        'my': 'ဖိုင်ပြောင်းပါ',
'es-ES': 'Cambiar archivo',
    'pt-BR': 'Trocar arquivo'
  },
  removeMediaFile: {
    'zh-CN': '移除文件',
    'en-US': 'Remove file',
    'zh-TW': '移除檔案',
    'ja-JP': 'ファイルを削除',
    'ko-KR': '파일 제거',
    'th-TH': 'ลบไฟล์',
    'vi-VN': 'Gỡ tệp',
    'id-ID': 'Hapus file',
        'my': 'ဖိုင်ဖယ်ရှားပါ',
'es-ES': 'Quitar archivo',
    'pt-BR': 'Remover arquivo'
  },
  mediaUploadHint: {
    'zh-CN': '上传图片、语音或视频后会自动识别话术类型。',
    'en-US': 'Upload an image, voice, or video file to detect the phrase type automatically.',
    'zh-TW': '上傳圖片、語音或影片後會自動識別話術類型。',
    'ja-JP': '画像、音声、動画をアップロードすると種類を自動判定します。',
    'ko-KR': '이미지, 음성 또는 동영상을 업로드하면 유형을 자동으로 감지합니다.',
    'th-TH': 'อัปโหลดรูปภาพ เสียง หรือวิดีโอเพื่อระบุประเภทอัตโนมัติ',
    'vi-VN': 'Tải ảnh, thoại hoặc video để tự nhận diện loại.',
    'id-ID': 'Unggah gambar, suara, atau video untuk mendeteksi tipe otomatis.',
        'my': 'ပုံ၊ အသံ သို့မဟုတ် ဗီဒီယိုတင်ပါက အမျိုးအစားကို အလိုအလျောက်သတ်မှတ်ပါမည်။',
'es-ES': 'Sube imagen, voz o vídeo para detectar el tipo automáticamente.',
    'pt-BR': 'Envie imagem, voz ou vídeo para detectar o tipo automaticamente.'
  },
  mediaSelected: {
    'zh-CN': '已选择 {name}',
    'en-US': 'Selected {name}',
    'zh-TW': '已選擇 {name}',
    'ja-JP': '{name} を選択済み',
    'ko-KR': '{name} 선택됨',
    'th-TH': 'เลือก {name}',
    'vi-VN': 'Đã chọn {name}',
    'id-ID': 'Dipilih {name}',
        'my': '{name} ကို ရွေးထားသည်။',
'es-ES': 'Seleccionado {name}',
    'pt-BR': '{name} selecionado'
  },
  voiceDuration: {
    'zh-CN': '{seconds}s',
    'en-US': '{seconds}s',
    'zh-TW': '{seconds}s',
    'ja-JP': '{seconds}s',
    'ko-KR': '{seconds}s',
    'th-TH': '{seconds}s',
    'vi-VN': '{seconds}s',
    'id-ID': '{seconds}s',
        'my': '{seconds}s',
'es-ES': '{seconds}s',
    'pt-BR': '{seconds}s'
  },
  category: {
    'zh-CN': '分类',
    'en-US': 'Category',
    'zh-TW': '分類',
    'ja-JP': '分類',
    'ko-KR': '분류',
    'th-TH': 'หมวดหมู่',
    'vi-VN': 'Danh mục',
    'id-ID': 'Kategori',
        'my': 'အမျိုးအစားခွဲခြားခြင်း။',
'es-ES': 'Categoría',
    'pt-BR': 'Categoria'
  },
  platformScope: {
    'zh-CN': '平台范围',
    'en-US': 'Platform scope',
    'zh-TW': '平台範圍',
    'ja-JP': '平台範囲',
    'ko-KR': '플랫폼 범위',
    'th-TH': 'ขอบเขตแพลตฟอร์ม',
    'vi-VN': 'Phạm vi nền tảng',
    'id-ID': 'Cakupan platform',
        'my': 'ပလပ်ဖောင်းနယ်ပယ်',
'es-ES': 'Alcance de plataforma',
    'pt-BR': 'Escopo da plataforma'
  },
  platformScopeDescription: {
    'zh-CN': '从当前支持的平台中选择，选择全部平台则不限制',
    'en-US': 'Choose from supported platforms. All platforms means no limit.',
    'zh-TW': '從目前支援的平台中選擇，選擇全部平台則不限制',
    'ja-JP': '対応済みプラットフォームから選択します。すべてを選ぶと制限しません',
    'ko-KR': '지원 플랫폼에서 선택합니다. 전체 플랫폼은 제한 없음을 의미합니다',
    'th-TH': 'เลือกจากแพลตฟอร์มที่รองรับ เลือกทั้งหมดคือไม่จำกัด',
    'vi-VN': 'Chọn từ nền tảng hỗ trợ. Tất cả nghĩa là không giới hạn.',
    'id-ID': 'Pilih dari platform yang didukung. Semua berarti tanpa batas.',
        'my': 'လက်ရှိပံ့ပိုးထားသော ပလပ်ဖောင်းများမှ ရွေးချယ်ပါ၊ ပလပ်ဖောင်းအားလုံးကို ရွေးချယ်ပါက ကန့်သတ်ချက်မရှိပါ။',
'es-ES': 'Elige plataformas compatibles. Todas significa sin límite.',
    'pt-BR': 'Escolha plataformas compatíveis. Todas significa sem limite.'
  },
  variables: {
    'zh-CN': '变量',
    'en-US': 'Variables',
    'zh-TW': '變數',
    'ja-JP': '変数',
    'ko-KR': '변수',
    'th-TH': 'ตัวแปร',
    'vi-VN': 'Biến',
    'id-ID': 'Variabel',
        'my': 'ပြောင်းလဲနိုင်သော',
'es-ES': 'Variables',
    'pt-BR': 'Variáveis'
  },
  importPreview: {
    'zh-CN': '导入预览',
    'en-US': 'Import Preview',
    'zh-TW': '匯入預覽',
    'ja-JP': 'インポート確認',
    'ko-KR': '가져오기 미리보기',
    'th-TH': 'ตัวอย่างนำเข้า',
    'vi-VN': 'Xem trước nhập',
    'id-ID': 'Pratinjau impor',
        'my': 'အစမ်းကြည့်ရှုခြင်းအား ထည့်သွင်းပါ။',
'es-ES': 'Vista previa de importación',
    'pt-BR': 'Prévia da importação'
  },
  'summary.total': {
    'zh-CN': '总 {count}',
    'en-US': '{count} total',
    'zh-TW': '總 {count}',
    'ja-JP': '合計 {count}',
    'ko-KR': '전체 {count}',
    'th-TH': 'รวม {count}',
    'vi-VN': 'Tổng {count}',
    'id-ID': 'Total {count}',
        'my': 'စုစုပေါင်း {count}',
'es-ES': '{count} total',
    'pt-BR': '{count} total'
  },
  'summary.valid': {
    'zh-CN': '可导入 {count}',
    'en-US': '{count} valid',
    'zh-TW': '可匯入 {count}',
    'ja-JP': '有効 {count}',
    'ko-KR': '유효 {count}',
    'th-TH': 'ใช้ได้ {count}',
    'vi-VN': 'Hợp lệ {count}',
    'id-ID': 'Valid {count}',
        'my': '{count} ကို တင်သွင်းနိုင်သည်။',
'es-ES': '{count} válidos',
    'pt-BR': '{count} válidos'
  },
  'summary.duplicate': {
    'zh-CN': '重复 {count}',
    'en-US': '{count} duplicate',
    'zh-TW': '重複 {count}',
    'ja-JP': '重複 {count}',
    'ko-KR': '중복 {count}',
    'th-TH': 'ซ้ำ {count}',
    'vi-VN': 'Trùng {count}',
    'id-ID': 'Duplikat {count}',
        'my': '{count} ကို ပြန်လုပ်ပါ။',
'es-ES': '{count} duplicados',
    'pt-BR': '{count} duplicados'
  },
  'summary.existingDuplicate': {
    'zh-CN': '本人重复 {count}',
    'en-US': '{count} already exists',
    'zh-TW': '本人重複 {count}',
    'ja-JP': '既存 {count}',
    'ko-KR': '기존 중복 {count}',
    'th-TH': 'มีอยู่แล้ว {count}',
    'vi-VN': 'Đã có {count}',
    'id-ID': '{count} sudah ada',
        'my': '{count} ရှိပြီးသား',
'es-ES': '{count} existentes',
    'pt-BR': '{count} existentes'
  },
  'summary.fileDuplicate': {
    'zh-CN': '文件重复 {count}',
    'en-US': '{count} duplicated in file',
    'zh-TW': '檔案重複 {count}',
    'ja-JP': 'ファイル内重複 {count}',
    'ko-KR': '파일 내 중복 {count}',
    'th-TH': 'ซ้ำในไฟล์ {count}',
    'vi-VN': 'Trùng trong tệp {count}',
    'id-ID': '{count} duplikat dalam file',
        'my': 'ဖိုင်တွင်း ထပ်နေသည် {count}',
'es-ES': '{count} duplicados en archivo',
    'pt-BR': '{count} duplicados no arquivo'
  },
  'summary.error': {
    'zh-CN': '错误 {count}',
    'en-US': '{count} error',
    'zh-TW': '錯誤 {count}',
    'ja-JP': 'エラー {count}',
    'ko-KR': '오류 {count}',
    'th-TH': 'ผิดพลาด {count}',
    'vi-VN': 'Lỗi {count}',
    'id-ID': 'Error {count}',
        'my': 'အမှား {count}',
'es-ES': '{count} errores',
    'pt-BR': '{count} erros'
  },
  'import.noCommit': {
    'zh-CN': '没有可提交的新文本话术。该文件中的文本已全部存在或在文件内重复，图片、语音、视频等媒体内容已按规则忽略。',
    'en-US': 'There are no new text quick replies to import. Text rows already exist or are duplicated in the file, and media rows are ignored by rule.',
    'zh-TW': '沒有可提交的新文字話術。檔案中的文字已全部存在或在檔案內重複，圖片、語音、影片等媒體內容已按規則忽略。',
    'ja-JP': 'インポートできる新しいテキスト定型文はありません。テキストは既存またはファイル内で重複しており、メディア行はルールにより無視されます。',
    'ko-KR': '가져올 새 텍스트 문구가 없습니다. 텍스트는 이미 있거나 파일 안에서 중복되었으며 미디어 항목은 규칙에 따라 무시됩니다.',
    'th-TH': 'ไม่มีข้อความตอบกลับด่วนใหม่ให้ยืนยันนำเข้า ข้อความมีอยู่แล้วหรือซ้ำในไฟล์ และสื่อถูกข้ามตามกฎ',
    'vi-VN': 'Không có câu trả lời nhanh dạng văn bản mới để nhập. Văn bản đã tồn tại hoặc bị trùng trong tệp, còn nội dung media được bỏ qua theo quy tắc.',
    'id-ID': 'Tidak ada balasan cepat teks baru untuk diimpor. Baris teks sudah ada atau duplikat di file, dan media diabaikan sesuai aturan.',
        'my': 'တင်သွင်းရန် စာသား quick reply အသစ်မရှိပါ။ စာသားများ ရှိပြီးသား သို့မဟုတ် ဖိုင်ထဲတွင် ထပ်နေပြီး မီဒီယာများကို စည်းမျဉ်းအရ လျစ်လျူရှုထားသည်။',
'es-ES': 'No hay nuevas respuestas rápidas de texto para importar. Los textos ya existen o están duplicados en el archivo, y los medios se ignoran por regla.',
    'pt-BR': 'Não há novas respostas rápidas de texto para importar. Os textos já existem ou estão duplicados no arquivo, e mídias são ignoradas pela regra.'
  },
  line: {
    'zh-CN': '行号',
    'en-US': 'Line',
    'zh-TW': '行號',
    'ja-JP': '行',
    'ko-KR': '행',
    'th-TH': 'บรรทัด',
    'vi-VN': 'Dòng',
    'id-ID': 'Baris',
        'my': 'လိုင်းနံပါတ်',
'es-ES': 'Línea',
    'pt-BR': 'Linha'
  },
  reason: {
    'zh-CN': '原因',
    'en-US': 'Reason',
    'zh-TW': '原因',
    'ja-JP': '理由',
    'ko-KR': '사유',
    'th-TH': 'เหตุผล',
    'vi-VN': 'Lý do',
    'id-ID': 'Alasan',
        'my': 'အကြောင်းပြချက်',
'es-ES': 'Motivo',
    'pt-BR': 'Motivo'
  },
  close: {
    'zh-CN': '关闭',
    'en-US': 'Close',
    'zh-TW': '關閉',
    'ja-JP': '閉じる',
    'ko-KR': '닫기',
    'th-TH': 'ปิด',
    'vi-VN': 'Đóng',
    'id-ID': 'Tutup',
        'my': 'ပိတ်ခြင်း။',
'es-ES': 'Cerrar',
    'pt-BR': 'Fechar'
  },
  commitImport: {
    'zh-CN': '提交导入',
    'en-US': 'Commit Import',
    'zh-TW': '提交匯入',
    'ja-JP': 'インポート確定',
    'ko-KR': '가져오기 확정',
    'th-TH': 'ยืนยันนำเข้า',
    'vi-VN': 'Xác nhận nhập',
    'id-ID': 'Terapkan impor',
        'my': 'တင်သွင်းပါ။',
'es-ES': 'Confirmar importación',
    'pt-BR': 'Confirmar importação'
  }
};

export function quickPhraseText(locale: Locale, key: QuickPhraseTextKey, values?: Record<string, string | number>) {
  let text = resolveDesktopUiLocalizedText(locale, QUICK_PHRASE_TEXT[key]);
  if (values) {
    for (const [name, value] of Object.entries(values)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

function quickPhraseStatusLabel(locale: Locale, status: QuickPhraseStatusV1) {
  return quickPhraseText(locale, status === 'enabled' ? 'status.enabled' : 'status.disabled');
}

function quickPhraseReplyTypeLabel(locale: Locale, replyType?: QuickPhraseReplyTypeV1 | null) {
  const normalized = replyType === 'image' || replyType === 'voice' || replyType === 'video' ? replyType : 'text';
  return quickPhraseText(locale, `type.${normalized}` as QuickPhraseTextKey);
}

export function quickPhraseKindLabel(locale: Locale, replyType?: QuickPhraseReplyTypeV1 | null) {
  const normalized = replyType === 'image' || replyType === 'voice' || replyType === 'video' ? replyType : 'text';
  return quickPhraseText(locale, `phraseKind.${normalized}` as QuickPhraseTextKey);
}

function formatDurationSeconds(seconds?: number | null) {
  const value = Math.floor(Number(seconds ?? 0));
  if (!Number.isFinite(value) || value <= 0) {
    return '--';
  }
  return `${value}s`;
}

function summarizePhraseContent(phrase: QuickPhraseV1) {
  const replyType = phrase.replyType ?? 'text';
  if (replyType === 'image') {
    return phrase.remark || phrase.mediaFileName || phrase.media?.fileName || '-';
  }
  if (replyType === 'voice') {
    const duration = phrase.durationSeconds ?? phrase.media?.durationSeconds ?? 0;
    const fileName = phrase.mediaFileName || phrase.media?.fileName || '';
    return `${formatDurationSeconds(duration)}${phrase.remark ? ` · ${phrase.remark}` : fileName ? ` · ${fileName}` : ''}`;
  }
  if (replyType === 'video') {
    return phrase.remark || phrase.mediaFileName || phrase.media?.fileName || '-';
  }
  return phrase.content;
}

function formatQuickPhraseBatchDeleteMode(mode: 'selected' | 'filter') {
  return mode === 'filter' ? '当前筛选' : '已选话术';
}

function requiresQuickPhraseBatchDeleteConfirm(preview: QuickPhraseBatchDeleteResultV1) {
  return preview.mode === 'filter' || preview.matched >= 20;
}

function hasEffectiveQuickPhraseBatchFilter(request: QuickPhraseBatchDeleteRequestV1) {
  const filter = request.filter ?? {};
  return Boolean(
    filter.q?.trim() ||
      filter.categoryId?.trim() ||
      filter.platform?.trim() ||
      filter.replyType ||
      filter.tag?.trim() ||
      filter.ownerQuery?.trim() ||
      filter.status === 'disabled'
  );
}

export function buildEmptyDraft(categoryId = '', replyType: QuickPhraseReplyTypeV1 = 'text'): QuickPhraseDraft {
  return {
    replyType,
    title: '',
    content: '',
    remark: '',
    mediaAssetId: '',
    mediaObjectKey: '',
    mediaMimeType: '',
    mediaFileName: '',
    mediaFileSize: 0,
    durationSeconds: 0,
    categoryId,
    tagsText: '',
    platformScopeText: 'all',
    variablesText: '',
    status: 'enabled'
  };
}

function isQuickPhraseMediaReplyType(
  replyType: QuickPhraseReplyTypeV1 | null | undefined
): replyType is Extract<QuickPhraseReplyTypeV1, 'image' | 'voice' | 'video'> {
  return replyType === 'image' || replyType === 'voice' || replyType === 'video';
}

function splitLooseList(value: string) {
  return value
    .split(/[,\n;，；|]/g)
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item, index, array) => array.indexOf(item) === index);
}

function joinLooseList(value: string[] | undefined, fallback = '') {
  return Array.isArray(value) && value.length ? value.join(', ') : fallback;
}

function normalizePlatformScopeValues(value: string) {
  const values = splitLooseList(value).filter((item) => QUICK_PHRASE_PLATFORM_VALUE_SET.has(item));
  if (values.length === 0 || values.includes('all')) {
    return ['all'];
  }
  return values;
}

function setPlatformScopeValues(values: string[]) {
  const normalized = values.filter((item) => QUICK_PHRASE_PLATFORM_VALUE_SET.has(item));
  if (normalized.length === 0 || normalized.includes('all')) {
    return 'all';
  }
  return normalized.filter((item, index, array) => array.indexOf(item) === index).join(', ');
}

export function buildDraftFromPhrase(phrase: QuickPhraseV1): QuickPhraseDraft {
  return {
    replyType: phrase.replyType ?? 'text',
    title: phrase.title,
    content: phrase.content,
    remark: phrase.remark ?? '',
    mediaAssetId: phrase.mediaAssetId ?? phrase.media?.assetId ?? '',
    mediaObjectKey: phrase.mediaObjectKey ?? phrase.media?.objectKey ?? '',
    mediaMimeType: phrase.mediaMimeType ?? phrase.media?.mimeType ?? '',
    mediaFileName: phrase.mediaFileName ?? phrase.media?.fileName ?? '',
    mediaFileSize: phrase.mediaFileSize ?? phrase.media?.fileSize ?? 0,
    durationSeconds: phrase.durationSeconds ?? phrase.media?.durationSeconds ?? 0,
    categoryId: phrase.categoryId ?? '',
    tagsText: joinLooseList(phrase.tags),
    platformScopeText: setPlatformScopeValues(phrase.platformScope),
    variablesText: joinLooseList(phrase.variables),
    status: phrase.status
  };
}

export function normalizePhrasePayload(
  draft: QuickPhraseDraft,
  options: { includeEmptyCategoryId?: boolean } = {}
): CreateQuickPhraseRequestV1 {
  const categoryId = draft.categoryId.trim();
  const mediaReplyType = isQuickPhraseMediaReplyType(draft.replyType) ? draft.replyType : 'image';
  const hasMedia = Boolean(draft.mediaAssetId || draft.mediaObjectKey);
  const replyType: QuickPhraseReplyTypeV1 = hasMedia ? mediaReplyType : 'text';
  const isMedia = replyType !== 'text';
  return {
    categoryId: categoryId || (options.includeEmptyCategoryId ? '' : undefined),
    replyType,
    title: draft.title.trim(),
    content: isMedia ? '' : draft.content.trim(),
    remark: draft.remark.trim(),
    mediaAssetId: isMedia ? draft.mediaAssetId || undefined : undefined,
    mediaObjectKey: isMedia ? draft.mediaObjectKey || undefined : undefined,
    mediaMimeType: isMedia ? draft.mediaMimeType || undefined : undefined,
    mediaFileName: isMedia ? draft.mediaFileName || undefined : undefined,
    mediaFileSize: isMedia ? draft.mediaFileSize || undefined : undefined,
    durationSeconds: isMedia && replyType === 'voice' ? draft.durationSeconds || undefined : undefined,
    tags: splitLooseList(draft.tagsText),
    platformScope: normalizePlatformScopeValues(draft.platformScopeText),
    variables: splitLooseList(draft.variablesText),
    status: draft.status
  };
}

function formatCapabilityLabel(
  capability: QuickPhraseCapabilitySnapshotV1 | null,
  locale: Locale
) {
  const status = capability?.status ?? 'disabled';
  const keyByStatus: Record<string, QuickPhraseTextKey> = {
    enabled: 'capability.enabled',
    read_only: 'capability.readOnly',
    degraded: 'capability.cached',
    disabled: 'capability.disabled',
    uninstalled: 'capability.uninstalled'
  };
  return quickPhraseText(locale, keyByStatus[status] ?? 'capability.disabled');
}

export function formatCapabilityHint(
  capability: QuickPhraseCapabilitySnapshotV1 | null,
  locale: Locale
) {
  switch (capability?.status) {
    case 'enabled':
      return quickPhraseText(locale, 'hint.enabled');
    case 'read_only':
      return quickPhraseText(locale, 'hint.readOnly');
    case 'degraded':
      return quickPhraseText(locale, 'hint.degraded');
    case 'uninstalled':
      return quickPhraseText(locale, 'hint.uninstalled');
    case 'disabled':
    default:
      return quickPhraseText(locale, 'hint.disabled');
  }
}

function resolveCategoryLabel(categories: QuickPhraseCategoryV1[], categoryId?: string, locale: Locale = 'zh-CN') {
  if (!categoryId) {
    return quickPhraseText(locale, 'uncategorized');
  }
  return categories.find((category) => category.id === categoryId)?.name ?? quickPhraseText(locale, 'uncategorized');
}

function resolveTreeKey(categoryId?: string | null) {
  return categoryId?.trim() || UNCATEGORIZED_KEY;
}

function buildCsvCell(value: unknown) {
  const text = Array.isArray(value) ? value.join('|') : `${value ?? ''}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function buildExportCsv(items: QuickPhraseV1[]) {
  const headers = ['categoryName', 'title', 'content', 'tags', 'platformScope', 'variables', 'status'];
  const rows = items.map((item) => [
    item.categoryName ?? '',
    item.title,
    item.content,
    item.tags,
    item.platformScope,
    item.variables,
    item.status
  ]);
  return [headers, ...rows].map((row) => row.map(buildCsvCell).join(',')).join('\n');
}

function downloadTextFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function importFormatLabel(format?: string) {
  switch (format) {
    case 'legacy_kt_json':
      return '旧版 KT JSON';
    case 'kt4_json_rows':
      return 'KT4 JSON';
    case 'kt4_json_array':
      return 'JSON 数组';
    case 'csv':
      return 'CSV';
    default:
      return format || '-';
  }
}

function importRowStatusColor(status: string) {
  if (status === 'valid' || status === 'committed') {
    return 'green';
  }
  if (status === 'duplicate') {
    return 'yellow';
  }
  if (status === 'ignored') {
    return 'gray';
  }
  return 'red';
}

function resolveQuickPhrasePinScope(phrase: QuickPhraseV1): QuickPhrasePinScopeV1 {
  return phrase.pinScope === 'category' ? 'category' : 'global';
}

function resolveQuickPhrasePinnedPriority(phrase: QuickPhraseV1, categoryContextKey: TreeCategoryKey | null) {
  if (phrase.pinned !== true) {
    return 2;
  }
  const pinScope = resolveQuickPhrasePinScope(phrase);
  if (pinScope === 'global') {
    return 0;
  }
  if (categoryContextKey && resolveTreeKey(phrase.categoryId) === categoryContextKey) {
    return 1;
  }
  return 2;
}

function isQuickPhrasePinnedInContext(phrase: QuickPhraseV1, categoryContextKey: TreeCategoryKey | null) {
  return resolveQuickPhrasePinnedPriority(phrase, categoryContextKey) < 2;
}

function resolveQuickPhraseReorderScope(
  phrase: QuickPhraseV1,
  categoryContextKey: TreeCategoryKey | null
): QuickPhraseReorderScopeV1 {
  if (phrase.pinned === true) {
    const pinScope = resolveQuickPhrasePinScope(phrase);
    if (pinScope === 'global') {
      return 'pinned_global';
    }
    if (categoryContextKey && resolveTreeKey(phrase.categoryId) === categoryContextKey) {
      return 'pinned_category';
    }
  }
  return categoryContextKey && categoryContextKey !== UNCATEGORIZED_KEY ? 'category' : 'unpinned';
}

function getQuickPhrasePinnedOrder(phrase: QuickPhraseV1) {
  if (Number.isFinite(phrase.pinnedSortOrder)) {
    return phrase.pinnedSortOrder as number;
  }
  if (Number.isFinite(phrase.sortOrder)) {
    return phrase.sortOrder;
  }
  return Number.MAX_SAFE_INTEGER;
}

function compareQuickPhrasePinnedPriority(
  left: QuickPhraseV1,
  right: QuickPhraseV1,
  categoryContextKey: TreeCategoryKey | null = null
) {
  const leftPriority = resolveQuickPhrasePinnedPriority(left, categoryContextKey);
  const rightPriority = resolveQuickPhrasePinnedPriority(right, categoryContextKey);
  if (leftPriority !== rightPriority) {
    return leftPriority - rightPriority;
  }
  if (leftPriority >= 2) {
    return 0;
  }
  const leftOrder = getQuickPhrasePinnedOrder(left);
  const rightOrder = getQuickPhrasePinnedOrder(right);
  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }
  return `${left.id ?? ''}`.localeCompare(`${right.id ?? ''}`);
}

function compareQuickPhrasesByPinnedAndSortOrder(
  left: QuickPhraseV1,
  right: QuickPhraseV1,
  categoryContextKey: TreeCategoryKey | null = null
) {
  const pinnedCompare = compareQuickPhrasePinnedPriority(left, right, categoryContextKey);
  if (pinnedCompare !== 0) {
    return pinnedCompare;
  }
  const leftSortOrder = Number.isFinite(left.sortOrder) ? left.sortOrder : Number.MAX_SAFE_INTEGER;
  const rightSortOrder = Number.isFinite(right.sortOrder) ? right.sortOrder : Number.MAX_SAFE_INTEGER;
  if (leftSortOrder !== rightSortOrder) {
    return leftSortOrder - rightSortOrder;
  }
  return `${left.id ?? ''}`.localeCompare(`${right.id ?? ''}`);
}

function buildTreeSections(
  categories: QuickPhraseCategoryV1[],
  phrases: QuickPhraseV1[],
  locale: Locale,
  options: { searching: boolean }
): TreeSection[] {
  const phraseMap = new Map<TreeCategoryKey, QuickPhraseV1[]>();
  for (const phrase of phrases) {
    const key = resolveTreeKey(phrase.categoryId);
    phraseMap.set(key, [...(phraseMap.get(key) ?? []), phrase]);
  }

  const sections: TreeSection[] = categories
    .map((category) => ({
      key: category.id,
      category,
      label: category.name,
      phrases: [...(phraseMap.get(category.id) ?? [])].sort((left, right) =>
        compareQuickPhrasesByPinnedAndSortOrder(left, right, category.id)
      ),
      sortOrder: category.sortOrder
    }))
    .filter((section) => !options.searching || section.phrases.length > 0);

  const uncategorized = [...(phraseMap.get(UNCATEGORIZED_KEY) ?? [])].sort((left, right) =>
    compareQuickPhrasesByPinnedAndSortOrder(left, right, UNCATEGORIZED_KEY)
  );
  if (uncategorized.length || !options.searching) {
    sections.push({
      key: UNCATEGORIZED_KEY,
      category: null,
      label: quickPhraseText(locale, 'uncategorized'),
      phrases: uncategorized,
      sortOrder: Number.MAX_SAFE_INTEGER
    });
  }

  for (const [key, items] of phraseMap.entries()) {
    if (key === UNCATEGORIZED_KEY || categories.some((category) => category.id === key)) {
      continue;
    }
    sections.push({
      key,
      category: null,
      label: items[0]?.categoryName || quickPhraseText(locale, 'unknownCategory'),
      phrases: [...items].sort((left, right) => compareQuickPhrasesByPinnedAndSortOrder(left, right, key)),
      sortOrder: Number.MAX_SAFE_INTEGER - 1
    });
  }

  return sections.sort((left, right) => left.sortOrder - right.sortOrder || left.label.localeCompare(right.label));
}

export interface QuickPhraseEditorFormProps {
  locale: Locale;
  writable: boolean;
  saving: boolean;
  draft: QuickPhraseDraft;
  setDraft: Dispatch<SetStateAction<QuickPhraseDraft>>;
  categoryOptions: Array<{ value: string; label: string }>;
  onSelectMedia: () => void;
  onRemoveMedia: () => void;
  onCancel: () => void;
  onSave: () => void;
}

export function QuickPhraseEditorForm({
  locale,
  writable,
  saving,
  draft,
  setDraft,
  categoryOptions,
  onSelectMedia,
  onRemoveMedia,
  onCancel,
  onSave
}: QuickPhraseEditorFormProps) {
  const [autoGenerateTitle, setAutoGenerateTitle] = useState(false);
  const [titleGenerating, setTitleGenerating] = useState(false);
  const [titleGenerateError, setTitleGenerateError] = useState<string | null>(null);
  const [platformHintOpened, setPlatformHintOpened] = useState(false);
  const contentRef = useRef(draft.content);
  const titleGenerationSeqRef = useRef(0);
  const lastGeneratedContentRef = useRef('');

  useEffect(() => {
    contentRef.current = draft.content;
  }, [draft.content]);

  useEffect(() => {
    if (draft.replyType === 'text') {
      return;
    }
    titleGenerationSeqRef.current += 1;
    setAutoGenerateTitle(false);
    setTitleGenerating(false);
    setTitleGenerateError(null);
  }, [draft.replyType]);

  async function handleGenerateTitleFromContent(force = false) {
    if ((!autoGenerateTitle && !force) || draft.replyType !== 'text' || !writable) {
      return;
    }
    const content = contentRef.current.trim();
    if (!content) {
      setTitleGenerateError(quickPhraseText(locale, 'titleGenerateEmptyContent'));
      return;
    }
    if (!force && content === lastGeneratedContentRef.current) {
      return;
    }

    const sequence = titleGenerationSeqRef.current + 1;
    titleGenerationSeqRef.current = sequence;
    setTitleGenerating(true);
    setTitleGenerateError(null);
    try {
      const result = await quickPhraseClient.generateTitle({ content });
      const title = `${result.title ?? ''}`.trim();
      if (!title) {
        throw new Error('quick_phrase_title_generate_empty');
      }
      if (titleGenerationSeqRef.current !== sequence || contentRef.current.trim() !== content) {
        return;
      }
      setDraft((current) => (current.content.trim() === content ? { ...current, title } : current));
      lastGeneratedContentRef.current = content;
    } catch (error) {
      if (titleGenerationSeqRef.current === sequence) {
        const normalized = normalizeQuickPhraseError(error);
        setTitleGenerateError(normalized || quickPhraseText(locale, 'titleGenerateFailed'));
      }
    } finally {
      if (titleGenerationSeqRef.current === sequence) {
        setTitleGenerating(false);
      }
    }
  }

  function handleAutoGenerateTitleChange(checked: boolean) {
    setAutoGenerateTitle(checked);
    setTitleGenerateError(null);
    if (!checked) {
      titleGenerationSeqRef.current += 1;
      setTitleGenerating(false);
      return;
    }
    window.setTimeout(() => {
      void handleGenerateTitleFromContent(true);
    }, 0);
  }

  function handleSaveClick() {
    if (autoGenerateTitle && draft.replyType === 'text') {
      if (titleGenerating) {
        setTitleGenerateError(quickPhraseText(locale, 'titleGenerating'));
        return;
      }
      if (!draft.title.trim()) {
        setTitleGenerateError(quickPhraseText(locale, 'titleGenerateRequired'));
        void handleGenerateTitleFromContent(true);
        return;
      }
    }
    onSave();
  }

  const platformScopeLabel = (
    <Group gap={4} wrap="nowrap">
      <Text span size="sm" fw={500}>
        {quickPhraseText(locale, 'platformScope')}
      </Text>
      <Tooltip
        opened={platformHintOpened}
        label={quickPhraseText(locale, 'platformScopeDescription')}
        withArrow
        multiline
        w={260}
        position="top-start"
        withinPortal
      >
        <ActionIcon
          size="xs"
          variant="subtle"
          aria-label={quickPhraseText(locale, 'platformScopeDescription')}
          onClick={(event) => {
            event.preventDefault();
            setPlatformHintOpened((current) => !current);
          }}
          onMouseEnter={() => setPlatformHintOpened(true)}
          onMouseLeave={() => setPlatformHintOpened(false)}
          onFocus={() => setPlatformHintOpened(true)}
          onBlur={() => setPlatformHintOpened(false)}
        >
          <IconHelpCircle size={14} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );

  return (
    <Stack gap="sm" className="quick-phrase-modal-body">
      <Stack gap={6}>
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <TextInput
            classNames={themedFieldClassNames}
            label={quickPhraseText(locale, 'phraseTitle')}
            value={draft.title}
            disabled={!writable || autoGenerateTitle || titleGenerating}
            error={titleGenerateError}
            rightSection={titleGenerating ? <Loader size={14} /> : undefined}
            style={{ flex: 1, minWidth: 0 }}
            onChange={(event) => setDraft((current) => ({ ...current, title: event.currentTarget.value }))}
          />
          <Checkbox
            size="xs"
            mt={34}
            label={quickPhraseText(locale, 'status.enabled')}
            checked={draft.status !== 'disabled'}
            disabled={!writable || saving}
            style={{ flexShrink: 0 }}
            onChange={(event) => setDraft((current) => ({
              ...current,
              status: event.currentTarget.checked ? 'enabled' : 'disabled'
            }))}
          />
        </Group>
        {draft.replyType === 'text' ? (
          <Checkbox
            size="xs"
            label={quickPhraseText(locale, 'autoGenerateTitle')}
            checked={autoGenerateTitle}
            disabled={!writable || saving}
            onChange={(event) => handleAutoGenerateTitleChange(event.currentTarget.checked)}
          />
        ) : null}
      </Stack>

      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
        <Select
          classNames={themedSelectClassNames}
          comboboxProps={themedComboboxProps}
          label={quickPhraseText(locale, 'category')}
          value={draft.categoryId}
          data={categoryOptions}
          disabled={!writable}
          onChange={(value) => setDraft((current) => ({ ...current, categoryId: value ?? '' }))}
        />
        <MultiSelect
          classNames={themedSelectClassNames}
          comboboxProps={themedComboboxProps}
          label={platformScopeLabel}
          value={normalizePlatformScopeValues(draft.platformScopeText)}
          data={QUICK_PHRASE_PLATFORM_OPTIONS}
          searchable
          clearable={false}
          disabled={!writable}
          onChange={(values) => setDraft((current) => {
            const currentValues = normalizePlatformScopeValues(current.platformScopeText);
            const nextValues =
              values.includes('all') && currentValues.includes('all') && values.length > 1
                ? values.filter((value) => value !== 'all')
                : values.includes('all')
                  ? ['all']
                  : values;
            return { ...current, platformScopeText: setPlatformScopeValues(nextValues) };
          })}
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
        <TextInput
          classNames={themedFieldClassNames}
          label={quickPhraseText(locale, 'table.tags')}
          value={draft.tagsText}
          disabled={!writable}
          onChange={(event) => setDraft((current) => ({ ...current, tagsText: event.currentTarget.value }))}
        />
        <TextInput
          classNames={themedFieldClassNames}
          label={quickPhraseText(locale, 'variables')}
          value={draft.variablesText}
          disabled={!writable}
          onChange={(event) => setDraft((current) => ({ ...current, variablesText: event.currentTarget.value }))}
        />
      </SimpleGrid>

      {draft.replyType === 'text' ? (
        <Stack gap={8}>
          <Textarea
            classNames={themedFieldClassNames}
            label={quickPhraseText(locale, 'content')}
            minRows={4}
            maxRows={10}
            autosize
            value={draft.content}
            disabled={!writable}
            onChange={(event) => setDraft((current) => ({ ...current, content: event.currentTarget.value }))}
            onBlur={() => void handleGenerateTitleFromContent()}
          />
          <Group justify="space-between" align="center" gap="sm">
            <Text size="xs" c="dimmed">
              {quickPhraseText(locale, 'mediaUploadHint')}
            </Text>
            <Button
              size="xs"
              variant="light"
              leftSection={<IconFileImport size={14} />}
              disabled={!writable || saving}
              onClick={onSelectMedia}
            >
              {quickPhraseText(locale, 'selectMediaFile')}
            </Button>
          </Group>
        </Stack>
      ) : (
        <Stack gap={8} className="quick-phrase-media-editor">
          <Group justify="space-between" align="center" wrap="nowrap">
            <Box miw={0}>
              <Text size="sm" fw={650}>
                {draft.mediaFileName || quickPhraseText(locale, draft.replyType === 'voice' ? 'selectVoice' : draft.replyType === 'video' ? 'selectVideo' : 'selectImage')}
              </Text>
              <Text size="xs" c="dimmed" truncate>
                {draft.mediaFileName
                  ? quickPhraseText(locale, 'mediaSelected', { name: draft.mediaFileName })
                  : draft.replyType === 'voice'
                    ? resolveDesktopUiBinaryValue(locale, '推荐 OGG、MP3、M4A，兼容 OPUS、AAC、WAV、AMR', 'Recommended: OGG, MP3, M4A. Also supports OPUS, AAC, WAV, AMR')
                    : draft.replyType === 'video'
                      ? resolveDesktopUiBinaryValue(locale, '推荐 MP4，兼容 3GP、MOV、M4V', 'Recommended: MP4. Also supports 3GP, MOV, M4V')
                    : 'JPG, PNG, WebP'}
              </Text>
              {draft.replyType === 'voice' && draft.durationSeconds ? (
                <Text size="xs" c="dimmed">
                  {quickPhraseText(locale, 'voiceDuration', { seconds: formatDurationSeconds(draft.durationSeconds) })}
                </Text>
              ) : null}
            </Box>
            <Group gap={6} wrap="nowrap">
              <Button
                size="xs"
                variant="light"
                leftSection={draft.replyType === 'voice' ? <IconVolume size={14} /> : draft.replyType === 'video' ? <IconVideo size={14} /> : <IconPhoto size={14} />}
                disabled={!writable || saving}
                onClick={onSelectMedia}
              >
                {quickPhraseText(locale, 'replaceMediaFile')}
              </Button>
              <Button
                size="xs"
                variant="subtle"
                leftSection={<IconTrash size={14} />}
                disabled={!writable || saving}
                onClick={onRemoveMedia}
              >
                {quickPhraseText(locale, 'removeMediaFile')}
              </Button>
            </Group>
          </Group>
        </Stack>
      )}

      <Textarea
        classNames={themedFieldClassNames}
        label={quickPhraseText(locale, 'remark')}
        minRows={2}
        maxRows={5}
        autosize
        value={draft.remark}
        disabled={!writable}
        onChange={(event) => setDraft((current) => ({ ...current, remark: event.currentTarget.value }))}
      />

      <Group justify="flex-end" mt="sm">
        <Button variant="subtle" onClick={onCancel}>
          {quickPhraseText(locale, 'cancel')}
        </Button>
        <Button disabled={!writable || saving || titleGenerating} onClick={handleSaveClick}>
          {quickPhraseText(locale, saving ? 'saving' : 'save')}
        </Button>
      </Group>
    </Stack>
  );
}

export function QuickPhraseWorkspace({
  locale,
  platform,
  capability: outerCapability,
  theme,
  editRequest,
  onPhraseSaved
}: QuickPhraseWorkspaceProps) {
  const [capability, setCapability] = useState<QuickPhraseCapabilitySnapshotV1 | null>(outerCapability ?? null);
  const [categories, setCategories] = useState<QuickPhraseCategoryV1[]>([]);
  const [phraseList, setPhraseList] = useState<QuickPhraseListResponseV1 | null>(null);
  const [statusFilter, setStatusFilter] = useState<'enabled' | 'disabled' | 'all'>('enabled');
  const [replyTypeFilter, setReplyTypeFilter] = useState<QuickPhraseReplyTypeV1 | 'all'>('all');
  const [tagFilter, setTagFilter] = useState('');
  const [platformFilter, setPlatformFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<Set<TreeCategoryKey>>(() => new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryEditorMode, setCategoryEditorMode] = useState<QuickPhraseCategoryEditorMode>('idle');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [categoryNameDraft, setCategoryNameDraft] = useState('');
  const [importPreview, setImportPreview] = useState<QuickPhraseImportPreviewV1 | null>(null);
  const [selectedPhraseIds, setSelectedPhraseIds] = useState<Set<string>>(() => new Set());
  const [batchDeleteDraft, setBatchDeleteDraft] = useState<QuickPhraseBatchDeleteDraft | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestSeqRef = useRef(0);
  const initialTreeAutoExpandedRef = useRef(false);
  const externalEditRequestNonceRef = useRef<number | null>(null);
  const [voicePlayback, setVoicePlayback] = useState<{ phraseId: string; current: number; duration: number; loading: boolean }>({
    phraseId: '',
    current: 0,
    duration: 0,
    loading: false
  });
  const readable = isQuickPhraseReadable(capability);
  const writable = isQuickPhraseWritable(capability);
  const cachedView = shouldUseQuickPhraseCachedView(capability);
  const writeActionsDisabled = !writable || saving;
  const phrases = phraseList?.items ?? [];
  const phraseListFullyLoaded = !phraseList || phraseList.items.length >= phraseList.total;
  const visiblePhraseIds = useMemo(() => phrases.map((phrase) => phrase.id), [phrases]);
  const visiblePhraseIdSet = useMemo(() => new Set(visiblePhraseIds), [visiblePhraseIds]);
  const visibleSelectedCount = visiblePhraseIds.filter((phraseId) => selectedPhraseIds.has(phraseId)).length;
  const selectedPhraseCount = selectedPhraseIds.size;
  const allVisibleSelected = visiblePhraseIds.length > 0 && visibleSelectedCount === visiblePhraseIds.length;
  const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected;
  const treeSections = useMemo(
    () => buildTreeSections(categories, phrases, locale, { searching: Boolean(searchQuery) }),
    [categories, locale, phrases, searchQuery]
  );
  const treeCategoryIds = treeSections.map((section) => section.key);
  const canReorder =
    writable &&
    supportsQuickPhraseReorder(capability) &&
    phraseListFullyLoaded &&
    !searchQuery &&
    replyTypeFilter === 'all' &&
    !tagFilter &&
    !platformFilter &&
    phrases.length > 1;
  const canPin = writable && supportsQuickPhrasePinned(capability);
  const phraseDragSourceIdRef = useRef<string | null>(null);
  const [draggingPhraseId, setDraggingPhraseId] = useState<string | null>(null);
  const [dragOverPhraseId, setDragOverPhraseId] = useState<string | null>(null);

  useEffect(() => {
    if (outerCapability) {
      setCapability(outerCapability);
    }
  }, [outerCapability]);

  useEffect(() => {
    setBatchDeleteDraft(null);
  }, [searchQuery, statusFilter, replyTypeFilter, tagFilter, platformFilter]);

  useEffect(() => {
    setSelectedPhraseIds((current) => {
      const next = new Set<string>();
      current.forEach((phraseId) => {
        if (visiblePhraseIdSet.has(phraseId)) {
          next.add(phraseId);
        }
      });
      return next.size === current.size ? current : next;
    });
  }, [visiblePhraseIdSet]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    quickPhraseClient
      .getCapability()
      .then((snapshot) => {
        if (active) {
          setCapability(snapshot);
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(normalizeQuickPhraseError(loadError));
        }
      });

    const off = quickPhraseClient.onCapabilityChanged((snapshot) => {
      setCapability(snapshot);
      if (snapshot.status === 'disabled' || snapshot.status === 'uninstalled') {
        setLoading(false);
      }
      if (snapshot.readOnly) {
        setCategoryEditorMode('idle');
      }
    });

    return () => {
      active = false;
      off();
    };
  }, []);

  useEffect(() => () => {
    audioRef.current?.pause();
    audioRef.current = null;
  }, []);

  useEffect(() => {
    const shouldAutoExpandInitialTree =
      !initialTreeAutoExpandedRef.current && treeSections.some((section) => section.phrases.length > 0);
    if (!searchQuery && !shouldAutoExpandInitialTree) {
      return;
    }

    setExpandedCategoryIds((current) => {
      const next = new Set(current);
      for (const section of treeSections) {
        if (searchQuery || section.phrases.length > 0) {
          next.add(section.key);
        }
      }
      return next;
    });

    if (shouldAutoExpandInitialTree) {
      initialTreeAutoExpandedRef.current = true;
    }
  }, [searchQuery, treeCategoryIds.join('|'), treeSections]);

  async function loadData(reason = 'manual') {
    if (!readable) {
      return;
    }
    const requestId = requestSeqRef.current + 1;
    requestSeqRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const [categoryResult, phraseResult] = await Promise.all([
        quickPhraseClient.listCategories(),
        quickPhraseClient.listPhrases({
          q: searchQuery || undefined,
          status: statusFilter === 'all' ? undefined : statusFilter,
          replyType: replyTypeFilter === 'all' ? undefined : replyTypeFilter,
          tag: tagFilter.trim() || undefined,
          platform: platformFilter || undefined,
          sortBy: 'sortOrder',
          sortDirection: 'asc',
          pinnedFirst: true,
          limit: QUICK_PHRASE_PAGE_LIMIT,
          offset: 0
        })
      ]);
      if (requestSeqRef.current !== requestId) {
        return;
      }
      setCategories(categoryResult.items ?? []);
      setPhraseList(phraseResult);
    } catch (loadError) {
      if (requestSeqRef.current === requestId) {
        setError(normalizeQuickPhraseError(loadError));
      }
    } finally {
      if (requestSeqRef.current === requestId) {
        setLoading(false);
      }
    }
    void reason;
  }

  useEffect(() => {
    if (!readable) {
      return;
    }
    void loadData('filters');
  }, [readable, searchQuery, statusFilter, replyTypeFilter, tagFilter, platformFilter]);

  useEffect(() => {
    const bridge = getQuickPhraseWindowBridge();
    if (typeof bridge.onQuickPhraseSaved !== 'function') {
      return undefined;
    }
    return bridge.onQuickPhraseSaved((payload) => {
      if (payload?.phrase) {
        onPhraseSaved?.(payload.phrase);
      }
      void loadData('window-save');
    });
  }, [onPhraseSaved, readable, searchQuery, statusFilter, replyTypeFilter, tagFilter, platformFilter]);

  function openCategoryCreateModal() {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    setEditingCategoryId(null);
    setCategoryNameDraft('');
    setCategoryEditorMode('create');
  }

  function openCategoryRenameModal(category: QuickPhraseCategoryV1) {
    if (!writable) {
      return;
    }
    setEditingCategoryId(category.id);
    setCategoryNameDraft(category.name);
    setCategoryEditorMode('rename');
  }

  async function handleSaveCategory() {
    const name = categoryNameDraft.trim();
    if (!writable || !name) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (categoryEditorMode === 'rename' && editingCategoryId) {
        await quickPhraseClient.updateCategory(editingCategoryId, { name });
      } else {
        await quickPhraseClient.createCategory({ name });
      }
      setCategoryEditorMode('idle');
      setEditingCategoryId(null);
      setCategoryNameDraft('');
      await loadData('category-save');
    } catch (categoryError) {
      setError(normalizeQuickPhraseError(categoryError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCategory(category: QuickPhraseCategoryV1) {
    if (!writable) {
      return;
    }
    const confirmed = window.confirm(
      quickPhraseText(locale, 'confirm.deleteCategory', { name: category.name })
    );
    if (!confirmed) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await quickPhraseClient.deleteCategory(category.id);
      await loadData('category-delete');
    } catch (categoryError) {
      setError(normalizeQuickPhraseError(categoryError));
    } finally {
      setSaving(false);
    }
  }

  function openPhraseWindow(args: {
    mode: 'create' | 'edit';
    phrase?: QuickPhraseV1 | null;
    categoryId?: string;
    replyType?: QuickPhraseReplyTypeV1;
  }) {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const bridge = getQuickPhraseWindowBridge();
    if (typeof bridge.openQuickPhraseEditWindow !== 'function') {
      setError(
        String(locale).toLowerCase().startsWith('zh')
          ? '快捷话术编辑窗口不可用'
          : 'Quick phrase editor window is unavailable'
      );
      return;
    }
    const normalizedPlatform = typeof platform === 'string' ? platform.trim() : '';
    void bridge.openQuickPhraseEditWindow({
      mode: args.mode,
      phrase: args.phrase ?? null,
      locale,
      theme,
      platform: normalizedPlatform || null,
      defaultReplyType: args.replyType ?? 'text',
      defaultCategoryId: args.categoryId === UNCATEGORIZED_KEY ? '' : args.categoryId ?? '',
      defaultPlatformScope: normalizedPlatform ? [normalizedPlatform] : ['all'],
      nonce: Date.now()
    }).catch((windowError) => {
      setError(normalizeQuickPhraseError(windowError));
    });
  }

  function beginCreatePhrase(categoryId = '', replyType: QuickPhraseReplyTypeV1 = 'text') {
    openPhraseWindow({ mode: 'create', categoryId, replyType });
  }

  function beginEditPhrase(phrase: QuickPhraseV1) {
    openPhraseWindow({ mode: 'edit', phrase });
  }

  useEffect(() => {
    if (!editRequest?.phrase?.id) {
      return;
    }
    if (externalEditRequestNonceRef.current === editRequest.nonce) {
      return;
    }
    externalEditRequestNonceRef.current = editRequest.nonce;
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }

    const categoryKey = editRequest.phrase.categoryId || UNCATEGORIZED_KEY;
    setError(null);
    setImportPreview(null);
    setCategoryEditorMode('idle');
    setEditingCategoryId(null);
    setSearchInput('');
    setSearchQuery('');
    setStatusFilter(editRequest.phrase.status === 'disabled' ? 'disabled' : 'enabled');
    setReplyTypeFilter('all');
    setTagFilter('');
    setPlatformFilter('');
    setExpandedCategoryIds((current) => {
      const next = new Set(current);
      next.add(categoryKey);
      return next;
    });
    beginEditPhrase(editRequest.phrase);
  }, [capability, editRequest, locale, writable]);

  function stopVoicePlayback() {
    audioRef.current?.pause();
    audioRef.current = null;
    setVoicePlayback({ phraseId: '', current: 0, duration: 0, loading: false });
  }

  async function toggleVoicePlayback(phrase: QuickPhraseV1) {
    if (voicePlayback.phraseId === phrase.id) {
      stopVoicePlayback();
      return;
    }
    stopVoicePlayback();
    const assetId = phrase.mediaAssetId ?? phrase.media?.assetId ?? '';
    if (!assetId) {
      setError('语音不可用');
      return;
    }
    setVoicePlayback({
      phraseId: phrase.id,
      current: 0,
      duration: phrase.durationSeconds ?? phrase.media?.durationSeconds ?? 0,
      loading: true
    });
    try {
      const preview = await quickPhraseClient.getMediaPreview(assetId, 3600);
      const audio = new Audio(preview.url);
      audioRef.current = audio;
      audio.addEventListener('timeupdate', () => {
        setVoicePlayback((current) => current.phraseId === phrase.id ? {
          ...current,
          current: Math.floor(audio.currentTime),
          duration: Math.floor(audio.duration || current.duration || phrase.durationSeconds || 0),
          loading: false
        } : current);
      });
      audio.addEventListener('ended', stopVoicePlayback);
      audio.addEventListener('error', () => {
        setError('播放失败');
        stopVoicePlayback();
      });
      await audio.play();
      setVoicePlayback((current) => current.phraseId === phrase.id ? { ...current, loading: false } : current);
    } catch (playError) {
      setError(normalizeQuickPhraseError(playError) || '播放失败');
      stopVoicePlayback();
    }
  }

  async function handleDeletePhrase(phrase: QuickPhraseV1) {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const confirmed = window.confirm(
      quickPhraseText(locale, 'confirm.deletePhrase', { name: phrase.title })
    );
    if (!confirmed) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await quickPhraseClient.deletePhrase(phrase.id);
      await loadData('delete');
    } catch (deleteError) {
      setError(normalizeQuickPhraseError(deleteError));
    } finally {
      setSaving(false);
    }
  }

  function buildBatchDeleteRequest(mode: 'selected' | 'filter'): QuickPhraseBatchDeleteRequestV1 {
    if (mode === 'selected') {
      return {
        mode,
        ids: [...selectedPhraseIds].sort()
      };
    }
    return {
      mode,
      filter: {
        q: searchQuery || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        replyType: replyTypeFilter === 'all' ? undefined : replyTypeFilter,
        tag: tagFilter.trim() || undefined,
        platform: platformFilter || undefined
      }
    };
  }

  function setPhraseSelected(phraseId: string, checked: boolean) {
    setBatchDeleteDraft(null);
    setSelectedPhraseIds((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(phraseId);
      } else {
        next.delete(phraseId);
      }
      return next;
    });
  }

  function setPhraseGroupSelected(phraseIds: string[], checked: boolean) {
    setBatchDeleteDraft(null);
    setSelectedPhraseIds((current) => {
      const next = new Set(current);
      phraseIds.forEach((phraseId) => {
        if (checked) {
          next.add(phraseId);
        } else {
          next.delete(phraseId);
        }
      });
      return next;
    });
  }

  function setVisiblePhrasesSelected(checked: boolean) {
    setPhraseGroupSelected(visiblePhraseIds, checked);
  }

  async function handlePreviewBatchDelete(mode: 'selected' | 'filter') {
    if (!writable) {
      setError(formatCapabilityHint(capability, locale));
      return;
    }
    const request = buildBatchDeleteRequest(mode);
    if (mode === 'selected' && !request.ids?.length) {
      setError('请先选择要删除的话术');
      return;
    }
    if (mode === 'filter' && !hasEffectiveQuickPhraseBatchFilter(request)) {
      setError('请先设置搜索、标签、平台、类型或停用状态等筛选条件后再批量删除');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const preview = await quickPhraseClient.previewBatchDelete(request);
      setBatchDeleteDraft({
        mode,
        request,
        preview,
        confirmText: ''
      });
    } catch (batchError) {
      setError(normalizeQuickPhraseError(batchError));
    } finally {
      setSaving(false);
    }
  }

  async function handleCommitBatchDelete() {
    if (!writable || !batchDeleteDraft?.preview.previewToken) {
      return;
    }
    const requireConfirm = requiresQuickPhraseBatchDeleteConfirm(batchDeleteDraft.preview);
    if (requireConfirm && batchDeleteDraft.confirmText.trim() !== '确认删除') {
      setError('请输入“确认删除”后再提交');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await quickPhraseClient.batchDelete({
        ...batchDeleteDraft.request,
        previewToken: batchDeleteDraft.preview.previewToken,
        requestId: `desktop-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`,
        confirmText: batchDeleteDraft.confirmText.trim() || undefined
      });
      setBatchDeleteDraft(null);
      setSelectedPhraseIds(new Set());
      await loadData('batch-delete');
    } catch (batchError) {
      setError(normalizeQuickPhraseError(batchError));
    } finally {
      setSaving(false);
    }
  }

  async function persistPhraseSectionOrder(section: TreeSection, reorderedGroupItems: QuickPhraseV1[]) {
    if (!canReorder || !phraseList) {
      return;
    }
    const categoryContextKey = section.key;
    const firstItem = reorderedGroupItems[0] ?? null;
    if (!firstItem) {
      return;
    }
    const scope = resolveQuickPhraseReorderScope(firstItem, categoryContextKey);
    const reorderedGroupIds = reorderedGroupItems.map((item) => item.id);
    const reorderedGroupIdSet = new Set(reorderedGroupIds);
    const replacementItems = reorderedGroupItems.map((item, index) => ({
      ...item,
      sortOrder: index + 1,
      pinnedSortOrder: isQuickPhrasePinnedInContext(item, categoryContextKey) ? index + 1 : item.pinnedSortOrder
    }));
    const nextItems = phraseList.items.map((item) => (
      reorderedGroupIdSet.has(item.id) ? replacementItems.shift() ?? item : item
    ));
    setPhraseList({ ...phraseList, items: nextItems });
    setSaving(true);
    setError(null);
    try {
      await quickPhraseClient.reorderPhrases({
        phraseIds: reorderedGroupIds,
        scope,
        categoryId: scope === 'category' || scope === 'pinned_category'
          ? section.category?.id ?? (section.key !== UNCATEGORIZED_KEY ? section.key : undefined)
          : undefined
      });
      await loadData('reorder');
    } catch (moveError) {
      setError(normalizeQuickPhraseError(moveError));
      await loadData('reorder-rollback');
    } finally {
      setSaving(false);
    }
  }

  async function handleSetPhrasePinned(phrase: QuickPhraseV1, pinScope?: QuickPhrasePinScopeV1) {
    if (!canPin || !phraseList) {
      return;
    }
    const nextPinned = Boolean(pinScope);
    const now = new Date().toISOString();
    setPhraseList({
      ...phraseList,
      items: phraseList.items.map((item) => (
        item.id === phrase.id
          ? {
              ...item,
              pinned: nextPinned,
              pinScope: nextPinned ? pinScope : undefined,
              pinnedAt: nextPinned ? (item.pinnedAt ?? now) : undefined,
              pinnedSortOrder: nextPinned ? (Number.isFinite(item.pinnedSortOrder) ? item.pinnedSortOrder : 0) : undefined
            }
          : item
      ))
    });
    setSaving(true);
    setError(null);
    try {
      const result = await quickPhraseClient.setPinned(phrase.id, nextPinned ? { pinned: true, pinScope } : { pinned: false });
      if (result.item) {
        setPhraseList((current) => current
          ? {
              ...current,
              items: current.items.map((item) => (item.id === result.item.id ? result.item : item))
            }
          : current);
      }
      await loadData(nextPinned ? 'pin' : 'unpin');
    } catch (pinError) {
      setError(normalizeQuickPhraseError(pinError));
      await loadData('pin-rollback');
    } finally {
      setSaving(false);
    }
  }

  function clearPhraseDragState() {
    phraseDragSourceIdRef.current = null;
    setDraggingPhraseId(null);
    setDragOverPhraseId(null);
  }

  function handlePhraseDragStart(event: ReactDragEvent<HTMLElement>, phrase: QuickPhraseV1) {
    const startedFromHandle =
      event.target instanceof Element &&
      event.target.closest('[data-quick-phrase-tree-drag-handle="true"]') !== null;
    if (!startedFromHandle || !canReorder || saving || !phrase.id) {
      event.preventDefault();
      return;
    }
    phraseDragSourceIdRef.current = phrase.id;
    setDraggingPhraseId(phrase.id);
    setDragOverPhraseId(null);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', phrase.id);
  }

  function handlePhraseDragOver(event: ReactDragEvent<HTMLElement>, phrase: QuickPhraseV1) {
    const sourceId = phraseDragSourceIdRef.current;
    if (!canReorder || !sourceId || !phrase.id || phrase.id === sourceId) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOverPhraseId(phrase.id);
  }

  async function handlePhraseDrop(event: ReactDragEvent<HTMLElement>, section: TreeSection, targetPhrase: QuickPhraseV1) {
    event.preventDefault();
    const sourceId = phraseDragSourceIdRef.current;
    clearPhraseDragState();
    if (!canReorder || !sourceId || !targetPhrase.id || sourceId === targetPhrase.id) {
      return;
    }
    const sourceIndex = section.phrases.findIndex((item) => item.id === sourceId);
    const targetIndex = section.phrases.findIndex((item) => item.id === targetPhrase.id);
    if (sourceIndex < 0 || targetIndex < 0) {
      return;
    }
    const sourcePhrase = section.phrases[sourceIndex];
    const categoryContextKey = section.key;
    if (
      !sourcePhrase ||
      resolveQuickPhraseReorderScope(sourcePhrase, categoryContextKey) !==
        resolveQuickPhraseReorderScope(targetPhrase, categoryContextKey)
    ) {
      return;
    }
    const reorderedGroupItems = [...section.phrases];
    const [moved] = reorderedGroupItems.splice(sourceIndex, 1);
    reorderedGroupItems.splice(targetIndex, 0, moved);
    await persistPhraseSectionOrder(section, reorderedGroupItems);
  }

  async function handleImportFile(file: File | null | undefined) {
    if (!file || !writable) {
      return;
    }
    setSaving(true);
    setError(null);
    setImportPreview(null);
    try {
      const text = await file.text();
      if (!text.trim()) {
        throw new Error(quickPhraseText(locale, 'error.noImportRows'));
      }
      const preview = await quickPhraseClient.previewImportFile({
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        content: text
      });
      setImportPreview(preview);
    } catch (importError) {
      setError(normalizeQuickPhraseError(importError));
    } finally {
      setSaving(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  async function handleCommitImport() {
    if (!writable || !importPreview?.id) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await quickPhraseClient.commitImport(importPreview.id);
      setImportPreview(result);
      await loadData('import-commit');
    } catch (commitError) {
      setError(normalizeQuickPhraseError(commitError));
    } finally {
      setSaving(false);
    }
  }

  async function handleExport(format: 'json' | 'csv') {
    if (!readable || cachedView) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await quickPhraseClient.exportPhrases();
      const timestamp = result.generatedAt.replace(/[:.]/g, '-');
      if (format === 'json') {
        downloadTextFile(
          `quick-phrases-${timestamp}.json`,
          JSON.stringify(result, null, 2),
          'application/json;charset=utf-8'
        );
      } else {
        downloadTextFile(
          `quick-phrases-${timestamp}.csv`,
          buildExportCsv(result.items),
          'text/csv;charset=utf-8'
        );
      }
    } catch (exportError) {
      setError(normalizeQuickPhraseError(exportError));
    } finally {
      setSaving(false);
    }
  }

  function toggleCategory(key: TreeCategoryKey) {
    setExpandedCategoryIds((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function expandAll() {
    setExpandedCategoryIds(new Set(treeCategoryIds));
  }

  function collapseAll() {
    setExpandedCategoryIds(new Set());
  }

  return (
    <Box className="quick-phrase-workspace" data-window-theme={theme}>
      <Paper withBorder p="md" className="quick-phrase-hero">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Box>
            <Title order={3}>{quickPhraseText(locale, 'title')}</Title>
            <Text c="dimmed" mt={6}>
              {quickPhraseText(locale, 'lead')}
            </Text>
          </Box>
          <Stack gap={6} align="flex-end">
            <Badge color={capability?.status === 'enabled' ? 'green' : capability?.status === 'degraded' ? 'yellow' : 'gray'}>
              {formatCapabilityLabel(capability, locale)}
            </Badge>
          </Stack>
        </Group>
      </Paper>

      {error ? (
        <Box className="quick-phrase-feedback" data-tone="error">
          <Text size="sm">{error}</Text>
        </Box>
      ) : null}

      <Paper withBorder p={0} className="quick-phrase-tree-panel">
        <Stack gap={0} h="100%">
          <Group justify="space-between" align="center" gap="sm" className="quick-phrase-tree-toolbar">
            <SimpleGrid cols={{ base: 1, md: 5 }} spacing="sm" className="quick-phrase-tree-filters">
              <TextInput
                classNames={themedFieldClassNames}
                value={searchInput}
                onChange={(event) => setSearchInput(event.currentTarget.value)}
                placeholder={quickPhraseText(locale, 'searchPlaceholder')}
              />
              <Select
                classNames={themedSelectClassNames}
                comboboxProps={themedComboboxProps}
                value={replyTypeFilter}
                onChange={(value) => setReplyTypeFilter((value as QuickPhraseReplyTypeV1 | 'all') ?? 'all')}
                data={[
                  { value: 'all', label: quickPhraseText(locale, 'type.all') },
                  { value: 'text', label: quickPhraseText(locale, 'type.text') },
                  { value: 'image', label: quickPhraseText(locale, 'type.image') },
                  { value: 'voice', label: quickPhraseText(locale, 'type.voice') },
                  { value: 'video', label: quickPhraseText(locale, 'type.video') }
                ]}
              />
              <Select
                classNames={themedSelectClassNames}
                comboboxProps={themedComboboxProps}
                value={statusFilter}
                onChange={(value) => setStatusFilter((value as 'enabled' | 'disabled' | 'all') ?? 'enabled')}
                data={[
                  { value: 'enabled', label: quickPhraseText(locale, 'status.enabled') },
                  { value: 'disabled', label: quickPhraseText(locale, 'status.disabled') },
                  { value: 'all', label: quickPhraseText(locale, 'status.all') }
                ]}
              />
              <TextInput
                classNames={themedFieldClassNames}
                value={tagFilter}
                onChange={(event) => setTagFilter(event.currentTarget.value)}
                placeholder={quickPhraseText(locale, 'table.tags')}
              />
              <TextInput
                classNames={themedFieldClassNames}
                value={platformFilter}
                onChange={(event) => setPlatformFilter(event.currentTarget.value)}
                placeholder={
                  platform
                    ? quickPhraseText(locale, 'platformExampleWithValue', { platform })
                    : quickPhraseText(locale, 'platformExample')
                }
              />
            </SimpleGrid>
            <Group gap={8} wrap="wrap" justify="flex-start" className="quick-phrase-tree-toolbar-actions">
              <Group gap={6} wrap="nowrap" className="quick-phrase-toolbar-action-group">
                <Button size="xs" variant="subtle" onClick={expandAll}>{quickPhraseText(locale, 'expandAll')}</Button>
                <Button size="xs" variant="subtle" onClick={collapseAll}>{quickPhraseText(locale, 'collapseAll')}</Button>
              </Group>
              <Divider orientation="vertical" className="quick-phrase-toolbar-divider" />
              <Group gap={6} wrap="nowrap" className="quick-phrase-toolbar-action-group">
                <Badge size="sm" variant="light" color={selectedPhraseCount > 0 ? 'red' : 'gray'}>
                  已选 {selectedPhraseCount}
                </Badge>
                <Button
                  size="xs"
                  variant="light"
                  color="red"
                  disabled={writeActionsDisabled || selectedPhraseCount === 0}
                  onClick={() => void handlePreviewBatchDelete('selected')}
                >
                  删除所选
                </Button>
                <Button
                  size="xs"
                  variant="subtle"
                  color="red"
                  disabled={writeActionsDisabled}
                  onClick={() => void handlePreviewBatchDelete('filter')}
                >
                  删除筛选
                </Button>
              </Group>
              <Divider orientation="vertical" className="quick-phrase-toolbar-divider" />
              <Group gap={6} wrap="nowrap" className="quick-phrase-toolbar-action-group">
                <Button size="xs" variant="light" disabled={!readable || cachedView || saving} leftSection={<IconFileExport size={14} />} onClick={() => void handleExport('json')}>
                  JSON
                </Button>
                <Button size="xs" variant="light" disabled={!readable || cachedView || saving} onClick={() => void handleExport('csv')}>
                  CSV
                </Button>
              </Group>
              <Divider orientation="vertical" className="quick-phrase-toolbar-divider" />
              <Group gap={6} wrap="nowrap" className="quick-phrase-toolbar-action-group">
                <Button size="xs" variant="light" leftSection={<IconFolderPlus size={14} />} disabled={writeActionsDisabled} onClick={openCategoryCreateModal}>
                  {quickPhraseText(locale, 'newCategory')}
                </Button>
                <input
                  ref={fileInputRef}
	                  hidden
	                  type="file"
	                  accept=".csv,.json,application/json,text/csv,text/plain"
                  onChange={(event) => void handleImportFile(event.currentTarget.files?.[0])}
                />
                <Button size="xs" variant="light" leftSection={<IconFileImport size={14} />} disabled={writeActionsDisabled} onClick={() => fileInputRef.current?.click()}>
                  {quickPhraseText(locale, 'import')}
                </Button>
              </Group>
              <Divider orientation="vertical" className="quick-phrase-toolbar-divider" />
              <Group gap={6} wrap="nowrap" className="quick-phrase-toolbar-action-group">
                <Button size="xs" leftSection={<IconPlus size={14} />} disabled={writeActionsDisabled} onClick={() => beginCreatePhrase()}>
                  {quickPhraseText(locale, 'newPhrase')}
                </Button>
              </Group>
            </Group>
          </Group>

          {batchDeleteDraft ? (
            <Box className="quick-phrase-bulk-confirm">
              <Group justify="space-between" align="flex-start" gap="md" wrap="nowrap">
                <Stack gap={4}>
                  <Text fw={760}>
                    准备删除{formatQuickPhraseBatchDeleteMode(batchDeleteDraft.mode)}：匹配 {batchDeleteDraft.preview.matched} 条，跳过 {batchDeleteDraft.preview.skipped} 条
                  </Text>
                  <Text size="xs" c="dimmed">
                    删除后不可恢复。提交前会校验预览令牌，若筛选条件或匹配结果变化，需要重新预览。
                  </Text>
                  {batchDeleteDraft.preview.reasons?.length ? (
                    <Group gap={6} wrap="wrap">
                      {batchDeleteDraft.preview.reasons.map((item) => (
                        <Badge key={item.code} size="xs" variant="light" color="yellow">
                          {item.message} {item.count}
                        </Badge>
                      ))}
                    </Group>
                  ) : null}
                </Stack>
                <Group gap={8} wrap="nowrap">
                  {requiresQuickPhraseBatchDeleteConfirm(batchDeleteDraft.preview) ? (
                    <TextInput
                      classNames={themedFieldClassNames}
                      size="xs"
                      w={132}
                      placeholder="输入确认删除"
                      value={batchDeleteDraft.confirmText}
                      onChange={(event) => setBatchDeleteDraft((current) => current ? { ...current, confirmText: event.currentTarget.value } : current)}
                    />
                  ) : null}
                  <Button
                    size="xs"
                    color="red"
                    disabled={
                      saving ||
                      batchDeleteDraft.preview.matched <= 0 ||
                      (requiresQuickPhraseBatchDeleteConfirm(batchDeleteDraft.preview) && batchDeleteDraft.confirmText.trim() !== '确认删除')
                    }
                    onClick={() => void handleCommitBatchDelete()}
                  >
                    确认删除
                  </Button>
                  <Button size="xs" variant="subtle" disabled={saving} onClick={() => setBatchDeleteDraft(null)}>
                    取消
                  </Button>
                </Group>
              </Group>
            </Box>
          ) : null}

          <Box className="quick-phrase-tree-head" role="row">
            <Checkbox
              size="xs"
              checked={allVisibleSelected}
              indeterminate={someVisibleSelected}
              disabled={writeActionsDisabled || visiblePhraseIds.length === 0}
              onChange={(event) => setVisiblePhrasesSelected(event.currentTarget.checked)}
            />
            <Text>{quickPhraseText(locale, 'table.nameContent')}</Text>
            <Text>{quickPhraseText(locale, 'table.type')}</Text>
            <Text>{quickPhraseText(locale, 'table.platform')}</Text>
            <Text>{quickPhraseText(locale, 'table.tags')}</Text>
            <Text>{quickPhraseText(locale, 'table.status')}</Text>
            <Text ta="right">{quickPhraseText(locale, 'table.actions')}</Text>
          </Box>

          <ScrollArea className="quick-phrase-tree-scroll" type="auto">
            <Stack gap={0}>
              {!readable ? (
                <Paper withBorder p="lg" className="quick-phrase-empty">
                  <Text fw={700}>{formatCapabilityLabel(capability, locale)}</Text>
                  <Text size="sm" c="dimmed" mt={4}>{formatCapabilityHint(capability, locale)}</Text>
                </Paper>
              ) : loading && !phraseList ? (
                <Text size="sm" c="dimmed">{quickPhraseText(locale, 'loading')}</Text>
              ) : treeSections.length ? (
                treeSections.map((section) => {
                  const expanded = expandedCategoryIds.has(section.key);
                  const sectionPhraseIds = section.phrases.map((phrase) => phrase.id);
                  const sectionSelectedCount = sectionPhraseIds.filter((phraseId) => selectedPhraseIds.has(phraseId)).length;
                  const sectionSelected = sectionPhraseIds.length > 0 && sectionSelectedCount === sectionPhraseIds.length;
                  const sectionPartiallySelected = sectionSelectedCount > 0 && !sectionSelected;
                  return (
                    <Box key={section.key} className="quick-phrase-tree-section">
                      <Box className="quick-phrase-tree-category-row">
                        <Group gap={10} wrap="nowrap" className="quick-phrase-tree-category-meta">
                          <Checkbox
                            size="xs"
                            checked={sectionSelected}
                            indeterminate={sectionPartiallySelected}
                            disabled={writeActionsDisabled || sectionPhraseIds.length === 0}
                            onChange={(event) => setPhraseGroupSelected(sectionPhraseIds, event.currentTarget.checked)}
                          />
                          <UnstyledButton
                            type="button"
                            className="quick-phrase-tree-category-main"
                            onClick={() => toggleCategory(section.key)}
                          >
                            {expanded ? <IconChevronDown size={16} /> : <IconChevronRight size={16} />}
                            <Text fw={760} truncate>{section.label}</Text>
                            <Badge variant="light" color="teal">
                              {quickPhraseText(locale, 'itemCount', { count: section.phrases.length })}
                            </Badge>
                          </UnstyledButton>
                        </Group>
                        <Group gap={4} justify="flex-end" wrap="nowrap">
                          <Button
                            size="compact-xs"
                            variant="subtle"
                            disabled={writeActionsDisabled}
                            onClick={() => beginCreatePhrase(section.key)}
                          >
                            {quickPhraseText(locale, 'addPhrase')}
                          </Button>
                          {section.category ? (
                            <>
                              <ActionIcon size="sm" variant="subtle" disabled={writeActionsDisabled} onClick={() => openCategoryRenameModal(section.category!)}>
                                <IconEdit size={14} />
                              </ActionIcon>
                              <ActionIcon size="sm" variant="subtle" color="red" disabled={writeActionsDisabled} onClick={() => void handleDeleteCategory(section.category!)}>
                                <IconTrash size={14} />
                              </ActionIcon>
                            </>
                          ) : null}
                        </Group>
                      </Box>
                      {expanded ? (
                        <Stack gap={4} className="quick-phrase-tree-children">
                          {section.phrases.length ? (
                            section.phrases.map((phrase) => {
                              const phrasePinScope = resolveQuickPhrasePinScope(phrase);
                              const phraseHasCategoryScope = resolveTreeKey(phrase.categoryId) !== UNCATEGORIZED_KEY;
                              return (
                              <Box
                                key={phrase.id}
                                className="quick-phrase-tree-phrase-row"
                                draggable={false}
                                data-draggable={canReorder ? 'true' : 'false'}
                                data-dragging={draggingPhraseId === phrase.id ? 'true' : 'false'}
                                data-drag-over={dragOverPhraseId === phrase.id ? 'true' : 'false'}
                                data-pinned={phrase.pinned === true ? 'true' : 'false'}
                                onDragOver={(event) => handlePhraseDragOver(event, phrase)}
                                onDrop={(event) => void handlePhraseDrop(event, section, phrase)}
                              >
                                <Box className="quick-phrase-tree-select-cell">
                                  <Checkbox
                                    size="xs"
                                    checked={selectedPhraseIds.has(phrase.id)}
                                    disabled={writeActionsDisabled}
                                    onChange={(event) => setPhraseSelected(phrase.id, event.currentTarget.checked)}
                                  />
                                </Box>
                                <Box
                                  className="quick-phrase-tree-phrase-copy"
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => beginEditPhrase(phrase)}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault();
                                      beginEditPhrase(phrase);
                                    }
                                  }}
                                >
                                  <Group gap="xs" wrap="nowrap">
                                    <Text className="quick-phrase-tree-phrase-title" truncate>{phrase.title}</Text>
                                    <Badge size="xs" variant="outline">
                                      {phrase.categoryName ?? resolveCategoryLabel(categories, phrase.categoryId, locale)}
                                    </Badge>
                                  </Group>
                                  <Text className="quick-phrase-tree-phrase-content" lineClamp={2}>
                                    {summarizePhraseContent(phrase)}
                                  </Text>
                                </Box>
                                <Group gap={6} wrap="nowrap" className="quick-phrase-tree-cell">
                                  {phrase.replyType === 'voice' ? (
                                    <ActionIcon
                                      size="sm"
                                      variant="light"
                                      color={voicePlayback.phraseId === phrase.id ? 'red' : 'teal'}
                                      loading={voicePlayback.phraseId === phrase.id && voicePlayback.loading}
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        void toggleVoicePlayback(phrase);
                                      }}
                                      aria-label={quickPhraseReplyTypeLabel(locale, 'voice')}
                                    >
                                      {voicePlayback.phraseId === phrase.id ? <IconPlayerStop size={14} /> : <IconPlayerPlay size={14} />}
                                    </ActionIcon>
                                  ) : phrase.replyType === 'image' ? (
                                    <IconPhoto size={16} color="var(--kt4-window-accent)" />
                                  ) : phrase.replyType === 'video' ? (
                                    <IconVideo size={16} color="var(--kt4-window-accent)" />
                                  ) : (
                                    <IconMessageCircle size={16} color="var(--kt4-window-muted)" />
                                  )}
                                  <Stack gap={0} className="quick-phrase-type-stack">
                                    <Badge size="xs" variant="light" color={phrase.replyType === 'voice' ? 'teal' : phrase.replyType === 'image' ? 'blue' : phrase.replyType === 'video' ? 'violet' : 'gray'}>
                                      {quickPhraseReplyTypeLabel(locale, phrase.replyType)}
                                    </Badge>
                                    {phrase.replyType === 'voice' ? (
                                      <Text size="xs" c="dimmed" truncate>
                                        {voicePlayback.phraseId === phrase.id
                                          ? `${formatDurationSeconds(voicePlayback.current)} / ${formatDurationSeconds(voicePlayback.duration || phrase.durationSeconds || phrase.media?.durationSeconds || 0)}`
                                          : formatDurationSeconds(phrase.durationSeconds ?? phrase.media?.durationSeconds ?? 0)}
                                      </Text>
                                    ) : null}
                                  </Stack>
                                </Group>
                                <Group gap={5} wrap="wrap" className="quick-phrase-tree-cell">
                                  {(phrase.platformScope.length ? phrase.platformScope : ['all']).slice(0, 3).map((item) => (
                                    <Badge key={item} size="xs" variant="light" color="blue">{item}</Badge>
                                  ))}
                                </Group>
                                <Group gap={5} wrap="wrap" className="quick-phrase-tree-cell">
                                  {phrase.tags.length ? phrase.tags.slice(0, 3).map((tag) => (
                                    <Badge key={tag} size="xs" variant="light" color="gray">{tag}</Badge>
                                  )) : <Text size="xs" c="dimmed">-</Text>}
                                </Group>
                                <Box className="quick-phrase-tree-cell">
                                  <Badge size="xs" variant="light" color={phrase.status === 'enabled' ? 'green' : 'gray'}>
                                    {quickPhraseStatusLabel(locale, phrase.status)}
                                  </Badge>
                                </Box>
                                <Group gap={2} justify="flex-end" wrap="nowrap" className="quick-phrase-tree-actions">
                                  {canPin ? (
                                    <Menu withinPortal position="bottom-end" shadow="md">
                                      <Menu.Target>
                                        <ActionIcon
                                          size="sm"
                                          variant={phrase.pinned === true ? 'light' : 'subtle'}
                                          color={phrase.pinned === true ? 'yellow' : 'gray'}
                                          disabled={saving}
                                          aria-label={
                                            phrase.pinned === true
                                              ? resolveDesktopUiBinaryValue(locale, '调整置顶快捷话术', 'Adjust quick phrase pin')
                                              : resolveDesktopUiBinaryValue(locale, '置顶快捷话术', 'Pin quick phrase')
                                          }
                                        >
                                          {phrase.pinned === true ? <IconPinnedOff size={14} /> : <IconPinned size={14} />}
                                        </ActionIcon>
                                      </Menu.Target>
                                      <Menu.Dropdown>
                                        <Menu.Item
                                          leftSection={phrase.pinned === true && phrasePinScope === 'global' ? <IconPinned size={14} /> : undefined}
                                          onClick={() => void handleSetPhrasePinned(phrase, 'global')}
                                        >
                                          {resolveDesktopUiBinaryValue(locale, '全局置顶', 'Pin globally')}
                                        </Menu.Item>
                                        <Menu.Item
                                          leftSection={phrase.pinned === true && phrasePinScope === 'category' ? <IconPinned size={14} /> : undefined}
                                          disabled={!phraseHasCategoryScope}
                                          onClick={() => void handleSetPhrasePinned(phrase, 'category')}
                                        >
                                          {resolveDesktopUiBinaryValue(locale, '分组置顶', 'Pin in category')}
                                        </Menu.Item>
                                        {phrase.pinned === true ? (
                                          <>
                                            <Menu.Divider />
                                            <Menu.Item
                                              color="gray"
                                              leftSection={<IconPinnedOff size={14} />}
                                              onClick={() => void handleSetPhrasePinned(phrase)}
                                            >
                                              {resolveDesktopUiBinaryValue(locale, '取消置顶', 'Unpin')}
                                            </Menu.Item>
                                          </>
                                        ) : null}
                                      </Menu.Dropdown>
                                    </Menu>
                                  ) : null}
                                  <Box
                                    className="quick-phrase-tree-drag-handle"
                                    aria-label="拖拽排序"
                                    draggable={canReorder && !saving}
                                    data-quick-phrase-tree-drag-handle="true"
                                    data-disabled={!canReorder || saving ? 'true' : 'false'}
                                    title={
                                      canReorder && !saving
                                        ? resolveDesktopUiBinaryValue(locale, '拖拽调整排序', 'Drag to reorder')
                                        : resolveDesktopUiBinaryValue(locale, '当前不可拖拽排序', 'Drag reorder is unavailable')
                                    }
                                    onDragStart={(event) => handlePhraseDragStart(event, phrase)}
                                    onDragEnd={clearPhraseDragState}
                                    onClick={(event) => event.stopPropagation()}
                                  >
                                    <IconGripVertical size={14} />
                                  </Box>
                                  <Button
                                    size="compact-xs"
                                    variant="subtle"
                                    leftSection={<IconEdit size={13} />}
                                    onClick={() => beginEditPhrase(phrase)}
                                  >
                                    {quickPhraseText(locale, 'edit')}
                                  </Button>
                                  <ActionIcon size="sm" color="red" variant="subtle" disabled={writeActionsDisabled} onClick={() => void handleDeletePhrase(phrase)}>
                                    <IconTrash size={14} />
                                  </ActionIcon>
                                </Group>
                              </Box>
                              );
                            })
                          ) : (
                            <Box className="quick-phrase-tree-empty-child">
                              <Text size="sm" c="dimmed">
                                {quickPhraseText(locale, 'emptyFilter')}
                              </Text>
                            </Box>
                          )}
                        </Stack>
                      ) : null}
                    </Box>
                  );
                })
              ) : (
                <Paper withBorder p="lg" className="quick-phrase-empty">
                  <Text fw={700}>{quickPhraseText(locale, 'emptyTitle')}</Text>
                  <Text size="sm" c="dimmed" mt={4}>
                    {quickPhraseText(locale, 'emptyLead')}
                  </Text>
                </Paper>
              )}
            </Stack>
          </ScrollArea>
        </Stack>
      </Paper>

      <ThemedModal
        theme={theme}
        opened={categoryEditorMode !== 'idle'}
        centered
        title={quickPhraseText(locale, categoryEditorMode === 'rename' ? 'renameCategory' : 'newCategory')}
        onClose={() => setCategoryEditorMode('idle')}
        classNames={quickPhraseModalClassNames}
      >
        <Stack gap="md" className="quick-phrase-modal-body">
          <TextInput
            classNames={themedFieldClassNames}
            label={quickPhraseText(locale, 'categoryName')}
            value={categoryNameDraft}
            onChange={(event) => setCategoryNameDraft(event.currentTarget.value)}
            disabled={!writable || saving}
          />
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setCategoryEditorMode('idle')}>
              {quickPhraseText(locale, 'cancel')}
            </Button>
            <Button disabled={!writable || saving || !categoryNameDraft.trim()} onClick={() => void handleSaveCategory()}>
              {quickPhraseText(locale, saving ? 'saving' : 'save')}
            </Button>
          </Group>
        </Stack>
      </ThemedModal>

      <ThemedModal
        theme={theme}
        opened={Boolean(importPreview)}
        size="xl"
        centered
        title={quickPhraseText(locale, 'importPreview')}
        onClose={() => setImportPreview(null)}
        classNames={quickPhraseModalClassNames}
      >
        {importPreview ? (
          <Stack gap="md" className="quick-phrase-modal-body">
            <Group gap="xs">
              {importPreview.detectedFormat ? (
                <Badge variant="light">格式 {importFormatLabel(importPreview.detectedFormat)}</Badge>
              ) : null}
              <Badge variant="light">{quickPhraseText(locale, 'summary.total', { count: importPreview.summary.totalRows })}</Badge>
              <Badge color="green" variant="light">{quickPhraseText(locale, 'summary.valid', { count: importPreview.summary.validRows })}</Badge>
              <Badge color="yellow" variant="light">{quickPhraseText(locale, 'summary.duplicate', { count: importPreview.summary.duplicateRows })}</Badge>
              {importPreview.summary.existingDuplicateRows ? (
                <Badge color="yellow" variant="outline">
                  {quickPhraseText(locale, 'summary.existingDuplicate', { count: importPreview.summary.existingDuplicateRows })}
                </Badge>
              ) : null}
              {importPreview.summary.fileDuplicateRows ? (
                <Badge color="yellow" variant="outline">
                  {quickPhraseText(locale, 'summary.fileDuplicate', { count: importPreview.summary.fileDuplicateRows })}
                </Badge>
              ) : null}
              <Badge color="red" variant="light">{quickPhraseText(locale, 'summary.error', { count: importPreview.summary.errorRows })}</Badge>
              {importPreview.summary.ignoredRows ? (
                <Badge color="gray" variant="light">忽略 {importPreview.summary.ignoredRows}</Badge>
              ) : null}
              {importPreview.summary.textRows ? (
                <Badge color="blue" variant="light">文本 {importPreview.summary.textRows}</Badge>
              ) : null}
              {importPreview.summary.imageRows ? (
                <Badge color="gray" variant="light">图片 {importPreview.summary.imageRows}</Badge>
              ) : null}
              {importPreview.summary.videoRows ? (
                <Badge color="gray" variant="light">视频 {importPreview.summary.videoRows}</Badge>
              ) : null}
              {importPreview.summary.remarkTitleRows ? (
                <Badge color="teal" variant="light">备注标题 {importPreview.summary.remarkTitleRows}</Badge>
              ) : null}
              {importPreview.summary.fallbackTitleRows ? (
                <Badge color="teal" variant="light">摘要标题 {importPreview.summary.fallbackTitleRows}</Badge>
              ) : null}
            </Group>
            {importPreview.status !== 'committed' && importPreview.summary.validRows === 0 ? (
              <Box className="quick-phrase-feedback" data-tone="warning">
                <Text size="sm">{quickPhraseText(locale, 'import.noCommit')}</Text>
              </Box>
            ) : null}
            <Divider />
            <ScrollArea h={360} type="auto" className="quick-phrase-import-scroll">
              <Table striped highlightOnHover className="quick-phrase-import-table">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th className="quick-phrase-import-table__line">{quickPhraseText(locale, 'line')}</Table.Th>
                    <Table.Th className="quick-phrase-import-table__title">{quickPhraseText(locale, 'phraseTitle')}</Table.Th>
                    <Table.Th className="quick-phrase-import-table__status">{quickPhraseText(locale, 'table.status')}</Table.Th>
                    <Table.Th className="quick-phrase-import-table__reason">{quickPhraseText(locale, 'reason')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {importPreview.rows.slice(0, 160).map((row) => (
                    <Table.Tr key={`${row.line}-${row.status}`}>
                      <Table.Td className="quick-phrase-import-table__line">{row.line}</Table.Td>
                      <Table.Td className="quick-phrase-import-table__title">{(row.phrase as QuickPhraseImportRowInputV1 | undefined)?.title ?? '-'}</Table.Td>
                      <Table.Td className="quick-phrase-import-table__status">
                        <Badge
	                          size="xs"
	                          color={importRowStatusColor(row.status)}
	                          variant="light"
                        >
                          {row.status}
                        </Badge>
                      </Table.Td>
                      <Table.Td className="quick-phrase-import-table__reason">{row.reason || '-'}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>
            <Group justify="flex-end">
              <Button variant="subtle" onClick={() => setImportPreview(null)}>
                {quickPhraseText(locale, 'close')}
              </Button>
              {writable && importPreview.status !== 'committed' ? (
                <Button disabled={saving || importPreview.summary.validRows === 0} onClick={() => void handleCommitImport()}>
                  {quickPhraseText(locale, 'commitImport')}
                </Button>
              ) : null}
            </Group>
          </Stack>
        ) : null}
      </ThemedModal>
    </Box>
  );
}
