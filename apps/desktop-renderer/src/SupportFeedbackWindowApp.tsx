import { normalizeDesktopUiLocale, resolveDateTimeLocale, resolveDesktopUiLocalizedText } from './i18n/locales';
import { resolveDefaultBurmeseTextFromPair } from './i18n/default-burmese-text';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Image,
  Modal,
  Paper,
  Select,
  Stack,
  Tabs,
  Text,
  Textarea,
  TextInput
} from '@mantine/core';
import { IconLifebuoy, IconPaperclip, IconRefresh, IconX } from '@tabler/icons-react';
import type {
  DesktopSupportAttachmentPreviewV1,
  DesktopSupportCreateFeedbackInputV1,
  DesktopSupportAttachmentV1,
  DesktopSupportLocalAttachmentInputV1,
  DesktopSupportMessageV1,
  DesktopSupportTicketDetailV1,
  DesktopSupportTicketListResultV1,
  DesktopSupportTicketStatusV1,
  DesktopSupportTicketV1,
  DesktopSupportTicketTypeV1
} from '@kt4/contracts';
import { themedFieldClassNames } from './components/shared/themed-mantine';
import {
  ThemedWindowShell,
  resolveWindowTheme,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme
} from './components/shared/window-appearance';
import {
  markSupportFeedbackTicketSeen,
} from './support-feedback-state';

type Locale = import('./i18n/locales').DesktopUiLocale;

interface SupportFeedbackBridgeApi {
  selectSupportAttachments(): Promise<DesktopSupportLocalAttachmentInputV1[]>;
  createSupportTicket(args: DesktopSupportCreateFeedbackInputV1): Promise<DesktopSupportTicketDetailV1>;
  listMySupportTickets(): Promise<DesktopSupportTicketListResultV1>;
  getMySupportTicket(args: { ticketId: string }): Promise<DesktopSupportTicketDetailV1>;
  addMySupportTicketMessage(args: {
    ticketId: string;
    message: {
      content: string;
      localAttachments?: DesktopSupportLocalAttachmentInputV1[];
    };
  }): Promise<DesktopSupportTicketDetailV1>;
  getSupportAttachmentPreview(args: {
    ticketId: string;
    attachmentId: string;
  }): Promise<DesktopSupportAttachmentPreviewV1>;
  onSupportFeedbackThemeChanged?(listener: (payload: { theme: DesktopWindowTheme }) => void): () => void;
}

interface SupportFeedbackDraftStorage {
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
}

const SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY = 'kt4-desktop-support-feedback-draft';
const SUPPORT_FEEDBACK_INCLUDE_DIAGNOSTIC = true;

type SupportLocalizedText = Parameters<typeof resolveDesktopUiLocalizedText>[1];

function supportLocalizedText(
  zhCN: string,
  enUS: string,
  zhTW: string,
  jaJP: string,
  koKR: string,
  thTH: string,
  viVN: string,
  idID: string,
  esES: string,
  ptBR: string
): SupportLocalizedText {
  return {
    'zh-CN': zhCN,
    'en-US': enUS,
    'zh-TW': zhTW,
    'ja-JP': jaJP,
    'ko-KR': koKR,
    'th-TH': thTH,
    'vi-VN': viVN,
    'id-ID': idID,
    my: resolveDefaultBurmeseTextFromPair(zhCN, enUS) ?? enUS,
    'es-ES': esES,
    'pt-BR': ptBR
  };
}

const SUPPORT_FEEDBACK_TEXT = {
  title: supportLocalizedText('反馈', 'Support', '回饋', 'サポート', '지원', 'ฝ่ายสนับสนุน', 'Hỗ trợ', 'Dukungan', 'Soporte', 'Suporte'),
  subtitle: supportLocalizedText(
    '提交意见、故障和补充记录',
    'Submit feedback, issues, and follow-ups',
    '提交意見、故障和補充記錄',
    '意見、不具合、追加情報を送信',
    '의견, 오류, 추가 내용을 제출',
    'ส่งความคิดเห็น ปัญหา และข้อมูลเพิ่มเติม',
    'Gửi góp ý, lỗi và bổ sung',
    'Kirim masukan, kendala, dan tindak lanjut',
    'Envía comentarios, incidencias y seguimientos',
    'Envie feedback, problemas e complementos'
  ),
  typeFeedback: supportLocalizedText('意见', 'Feedback', '意見', '意見', '의견', 'ความคิดเห็น', 'Góp ý', 'Masukan', 'Comentario', 'Feedback'),
  typeBug: supportLocalizedText('故障', 'Bug', '故障', '不具合', '오류', 'ปัญหา', 'Lỗi', 'Bug', 'Incidencia', 'Falha'),
  typeQuestion: supportLocalizedText('咨询', 'Question', '諮詢', '質問', '문의', 'คำถาม', 'Câu hỏi', 'Pertanyaan', 'Consulta', 'Pergunta'),
  typeOther: supportLocalizedText('其它', 'Other', '其他', 'その他', '기타', 'อื่นๆ', 'Khác', 'Lainnya', 'Otro', 'Outro'),
  statusOpen: supportLocalizedText('待处理', 'Open', '待處理', '未対応', '대기 중', 'รอดำเนินการ', 'Đang mở', 'Terbuka', 'Abierto', 'Aberto'),
  statusProcessing: supportLocalizedText('处理中', 'Processing', '處理中', '対応中', '처리 중', 'กำลังดำเนินการ', 'Đang xử lý', 'Diproses', 'En proceso', 'Em processamento'),
  statusWaiting: supportLocalizedText('待补充', 'Waiting', '待補充', '追加待ち', '추가 필요', 'รอข้อมูล', 'Chờ bổ sung', 'Menunggu', 'En espera', 'Aguardando'),
  statusResolved: supportLocalizedText('已解决', 'Resolved', '已解決', '解決済み', '해결됨', 'แก้ไขแล้ว', 'Đã xử lý', 'Selesai', 'Resuelto', 'Resolvido'),
  statusClosed: supportLocalizedText('已关闭', 'Closed', '已關閉', 'クローズ', '종료됨', 'ปิดแล้ว', 'Đã đóng', 'Ditutup', 'Cerrado', 'Fechado'),
  senderSupport: supportLocalizedText('客服', 'Support', '客服', 'サポート', '지원', 'ฝ่ายสนับสนุน', 'Hỗ trợ', 'Dukungan', 'Soporte', 'Suporte'),
  senderSystem: supportLocalizedText('系统', 'System', '系統', 'システム', '시스템', 'ระบบ', 'Hệ thống', 'Sistem', 'Sistema', 'Sistema'),
  senderMe: supportLocalizedText('我', 'Me', '我', '自分', '나', 'ฉัน', 'Tôi', 'Saya', 'Yo', 'Eu'),
  summaryWaiting: supportLocalizedText('等待你补充信息', 'Waiting for your update', '等待你補充資訊', '追加情報待ち', '추가 정보를 기다리는 중', 'รอข้อมูลจากคุณ', 'Đang chờ bạn bổ sung', 'Menunggu pembaruan Anda', 'Esperando tu actualización', 'Aguardando sua atualização'),
  summaryProcessing: supportLocalizedText('客服正在处理', 'Support is working on it', '客服正在處理', 'サポートが対応中', '지원팀 처리 중', 'ฝ่ายสนับสนุนกำลังดำเนินการ', 'Hỗ trợ đang xử lý', 'Dukungan sedang menangani', 'Soporte lo está atendiendo', 'Suporte está tratando'),
  summaryResolved: supportLocalizedText('问题已解决', 'Resolved', '問題已解決', '解決済み', '문제가 해결됨', 'แก้ไขแล้ว', 'Đã giải quyết', 'Selesai', 'Resuelto', 'Resolvido'),
  summaryClosed: supportLocalizedText('工单已关闭', 'Closed', '工單已關閉', 'チケットはクローズ済み', '티켓 종료됨', 'ปิดทิกเก็ตแล้ว', 'Phiếu đã đóng', 'Tiket ditutup', 'Ticket cerrado', 'Ticket fechado'),
  summarySubmitted: supportLocalizedText('已提交，等待客服处理', 'Submitted, waiting for support', '已提交，等待客服處理', '送信済み、対応待ち', '제출됨, 지원팀 대기', 'ส่งแล้ว รอฝ่ายสนับสนุน', 'Đã gửi, chờ hỗ trợ', 'Terkirim, menunggu dukungan', 'Enviado, esperando soporte', 'Enviado, aguardando suporte'),
  screenshot: supportLocalizedText('界面截图', 'Screenshot', '介面截圖', '画面スクリーンショット', '화면 캡처', 'ภาพหน้าจอ', 'Ảnh màn hình', 'Tangkapan layar', 'Captura', 'Captura de tela'),
  view: supportLocalizedText('查看', 'View', '查看', '表示', '보기', 'ดู', 'Xem', 'Lihat', 'Ver', 'Ver'),
  bridgeUnavailable: supportLocalizedText('预加载桥不可用', 'Preload bridge unavailable', '預載橋接不可用', 'プリロードブリッジを利用できません', '프리로드 브리지를 사용할 수 없습니다', 'preload bridge ไม่พร้อมใช้งาน', 'Preload bridge chưa khả dụng', 'Preload bridge tidak tersedia', 'Preload bridge no disponible', 'Preload bridge indisponível'),
  titleRequired: supportLocalizedText('请填写标题和内容', 'Title and description are required.', '請填寫標題和內容', 'タイトルと内容を入力してください。', '제목과 내용을 입력하세요.', 'กรุณากรอกหัวข้อและเนื้อหา', 'Vui lòng nhập tiêu đề và nội dung.', 'Judul dan isi wajib diisi.', 'El título y la descripción son obligatorios.', 'Título e descrição são obrigatórios.'),
  submitted: supportLocalizedText('反馈已提交', 'Feedback submitted', '回饋已提交', '送信しました', '피드백 제출됨', 'ส่งความคิดเห็นแล้ว', 'Đã gửi phản hồi', 'Masukan terkirim', 'Feedback enviado', 'Feedback enviado'),
  draftSaved: supportLocalizedText('，草稿已保留', ', draft saved', '，草稿已保留', '、下書きを保存しました', ', 초안 저장됨', ' บันทึกร่างแล้ว', ', đã lưu bản nháp', ', draf disimpan', ', borrador guardado', ', rascunho salvo'),
  replyRequired: supportLocalizedText('请填写补充内容', 'Reply content is required.', '請填寫補充內容', '返信内容を入力してください。', '추가 내용을 입력하세요.', 'กรุณากรอกข้อมูลเพิ่มเติม', 'Vui lòng nhập nội dung bổ sung.', 'Isi balasan wajib diisi.', 'El contenido de la respuesta es obligatorio.', 'Conteúdo da resposta é obrigatório.'),
  replyAdded: supportLocalizedText('已补充反馈', 'Reply added', '已補充回饋', '返信を追加しました', '답변 추가됨', 'เพิ่มคำตอบแล้ว', 'Đã bổ sung phản hồi', 'Balasan ditambahkan', 'Respuesta añadida', 'Resposta adicionada'),
  imagePreview: supportLocalizedText('图片预览', 'Image preview', '圖片預覽', '画像プレビュー', '이미지 미리보기', 'ดูตัวอย่างรูปภาพ', 'Xem trước ảnh', 'Pratinjau gambar', 'Vista previa de imagen', 'Prévia da imagem'),
  loadingImage: supportLocalizedText('正在加载图片...', 'Loading image...', '正在載入圖片...', '画像を読み込み中...', '이미지 로딩 중...', 'กำลังโหลดรูปภาพ...', 'Đang tải ảnh...', 'Memuat gambar...', 'Cargando imagen...', 'Carregando imagem...'),
  close: supportLocalizedText('关闭', 'Close', '關閉', '閉じる', '닫기', 'ปิด', 'Đóng', 'Tutup', 'Cerrar', 'Fechar'),
  tabCreate: supportLocalizedText('提交', 'Submit', '提交', '送信', '제출', 'ส่ง', 'Gửi', 'Kirim', 'Enviar', 'Enviar'),
  tabTickets: supportLocalizedText('记录', 'Tickets', '記錄', '履歴', '기록', 'รายการ', 'Lịch sử', 'Tiket', 'Tickets', 'Tickets'),
  fieldType: supportLocalizedText('类型', 'Type', '類型', '種類', '유형', 'ประเภท', 'Loại', 'Jenis', 'Tipo', 'Tipo'),
  fieldTitle: supportLocalizedText('标题', 'Title', '標題', 'タイトル', '제목', 'หัวข้อ', 'Tiêu đề', 'Judul', 'Título', 'Título'),
  titlePlaceholder: supportLocalizedText('简要描述问题或建议', 'Briefly describe the issue or suggestion', '簡要描述問題或建議', '問題や提案を簡潔に入力', '문제 또는 제안을 간단히 설명', 'อธิบายปัญหาหรือข้อเสนอแนะสั้นๆ', 'Mô tả ngắn gọn vấn đề hoặc đề xuất', 'Jelaskan singkat masalah atau saran', 'Describe brevemente el problema o sugerencia', 'Descreva brevemente o problema ou sugestão'),
  fieldDescription: supportLocalizedText('内容', 'Description', '內容', '内容', '내용', 'รายละเอียด', 'Nội dung', 'Deskripsi', 'Descripción', 'Descrição'),
  descriptionPlaceholder: supportLocalizedText('补充复现步骤、期望结果或影响范围', 'Add steps, expected result, or impact', '補充重現步驟、期望結果或影響範圍', '再現手順、期待結果、影響範囲を入力', '재현 단계, 기대 결과 또는 영향 범위 추가', 'เพิ่มขั้นตอน ผลลัพธ์ที่คาดหวัง หรือผลกระทบ', 'Thêm bước tái hiện, kết quả mong muốn hoặc phạm vi ảnh hưởng', 'Tambahkan langkah, hasil yang diharapkan, atau dampak', 'Añade pasos, resultado esperado o impacto', 'Adicione passos, resultado esperado ou impacto'),
  attachments: supportLocalizedText('附件', 'Attachments', '附件', '添付', '첨부 파일', 'ไฟล์แนบ', 'Tệp đính kèm', 'Lampiran', 'Adjuntos', 'Anexos'),
  attachmentsHint: supportLocalizedText('支持图片、PDF、日志和压缩包，最多 10 个。', 'Images, PDF, logs, and zip files. Up to 10.', '支援圖片、PDF、日誌和壓縮包，最多 10 個。', '画像、PDF、ログ、ZIPに対応。最大10件。', '이미지, PDF, 로그, 압축 파일 지원. 최대 10개.', 'รองรับรูปภาพ PDF log และ zip สูงสุด 10 ไฟล์', 'Hỗ trợ ảnh, PDF, log và tệp nén, tối đa 10.', 'Gambar, PDF, log, dan zip. Maksimal 10.', 'Imágenes, PDF, logs y ZIP. Hasta 10.', 'Imagens, PDF, logs e zip. Até 10.'),
  add: supportLocalizedText('添加', 'Add', '新增', '追加', '추가', 'เพิ่ม', 'Thêm', 'Tambah', 'Añadir', 'Adicionar'),
  removeAttachment: supportLocalizedText('移除附件', 'Remove attachment', '移除附件', '添付を削除', '첨부 제거', 'ลบไฟล์แนบ', 'Xóa tệp đính kèm', 'Hapus lampiran', 'Eliminar adjunto', 'Remover anexo'),
  cancel: supportLocalizedText('取消', 'Cancel', '取消', 'キャンセル', '취소', 'ยกเลิก', 'Hủy', 'Batal', 'Cancelar', 'Cancelar'),
  submitFeedback: supportLocalizedText('提交反馈', 'Submit', '提交回饋', '送信', '피드백 제출', 'ส่งความคิดเห็น', 'Gửi phản hồi', 'Kirim masukan', 'Enviar', 'Enviar'),
  myTickets: supportLocalizedText('我的反馈', 'My tickets', '我的回饋', '自分のチケット', '내 피드백', 'ความคิดเห็นของฉัน', 'Phản hồi của tôi', 'Tiket saya', 'Mis tickets', 'Meus tickets'),
  refresh: supportLocalizedText('刷新', 'Refresh', '重新整理', '更新', '새로고침', 'รีเฟรช', 'Làm mới', 'Segarkan', 'Actualizar', 'Atualizar'),
  loading: supportLocalizedText('正在加载...', 'Loading...', '正在載入...', '読み込み中...', '로딩 중...', 'กำลังโหลด...', 'Đang tải...', 'Memuat...', 'Cargando...', 'Carregando...'),
  emptyTickets: supportLocalizedText('暂无反馈记录', 'No support tickets yet', '暫無回饋記錄', 'チケットはありません', '피드백 기록이 없습니다', 'ยังไม่มีรายการ', 'Chưa có phản hồi', 'Belum ada tiket', 'Aún no hay tickets', 'Ainda não há tickets'),
  created: supportLocalizedText('创建', 'Created', '建立', '作成', '생성', 'สร้าง', 'Tạo', 'Dibuat', 'Creado', 'Criado'),
  myFeedback: supportLocalizedText('我提交的反馈', 'My feedback', '我提交的回饋', '自分のフィードバック', '내가 제출한 피드백', 'ความคิดเห็นที่ฉันส่ง', 'Phản hồi tôi đã gửi', 'Masukan saya', 'Mi feedback', 'Meu feedback'),
  closedNote: supportLocalizedText('该工单已收口，如需继续反馈请提交新工单。', 'This ticket is closed. Submit a new ticket for further feedback.', '該工單已收口，如需繼續回饋請提交新工單。', 'このチケットは終了しました。続きは新しいチケットで送信してください。', '이 티켓은 종료되었습니다. 추가 피드백은 새 티켓으로 제출하세요.', 'ทิกเก็ตนี้ปิดแล้ว หากต้องการแจ้งเพิ่มให้ส่งทิกเก็ตใหม่', 'Phiếu này đã đóng. Hãy gửi phiếu mới nếu cần phản hồi thêm.', 'Tiket ini ditutup. Kirim tiket baru untuk masukan lanjutan.', 'Este ticket está cerrado. Envía uno nuevo para continuar.', 'Este ticket está fechado. Envie um novo para continuar.'),
  addReply: supportLocalizedText('补充说明', 'Add reply', '補充說明', '返信を追加', '추가 설명', 'เพิ่มคำตอบ', 'Bổ sung', 'Tambah balasan', 'Añadir respuesta', 'Adicionar resposta'),
  replyPlaceholder: supportLocalizedText('继续补充问题、截图说明或处理结果反馈', 'Add details or follow-up feedback', '繼續補充問題、截圖說明或處理結果回饋', '詳細や追加フィードバックを入力', '세부 내용 또는 추가 피드백 입력', 'เพิ่มรายละเอียดหรือข้อเสนอแนะเพิ่มเติม', 'Bổ sung chi tiết hoặc phản hồi tiếp theo', 'Tambahkan detail atau tindak lanjut', 'Añade detalles o seguimiento', 'Adicione detalhes ou acompanhamento'),
  optionalAttachments: supportLocalizedText('附件（可选）', 'Attachments (optional)', '附件（選填）', '添付（任意）', '첨부 파일(선택)', 'ไฟล์แนบ (ไม่บังคับ)', 'Tệp đính kèm (tùy chọn)', 'Lampiran (opsional)', 'Adjuntos (opcional)', 'Anexos (opcional)'),
  replyAttachmentsHint: supportLocalizedText('补充说明可继续添加附件，最多 10 个。', 'You can continue adding attachments, up to 10.', '補充說明可繼續新增附件，最多 10 個。', '返信にも添付を追加できます。最大10件。', '추가 설명에도 첨부 가능, 최대 10개.', 'สามารถเพิ่มไฟล์แนบได้สูงสุด 10 ไฟล์', 'Có thể tiếp tục thêm tệp, tối đa 10.', 'Anda dapat menambah lampiran hingga 10.', 'Puedes seguir añadiendo hasta 10 adjuntos.', 'Você pode adicionar até 10 anexos.'),
  addMore: supportLocalizedText('继续添加', 'Add more', '繼續新增', 'さらに追加', '계속 추가', 'เพิ่มอีก', 'Thêm nữa', 'Tambah lagi', 'Añadir más', 'Adicionar mais'),
  addAttachment: supportLocalizedText('添加附件', 'Add', '新增附件', '添付を追加', '첨부 추가', 'เพิ่มไฟล์แนบ', 'Thêm tệp', 'Tambah lampiran', 'Añadir', 'Adicionar'),
  sendReply: supportLocalizedText('发送补充', 'Send reply', '送出補充', '返信を送信', '답변 보내기', 'ส่งคำตอบ', 'Gửi bổ sung', 'Kirim balasan', 'Enviar respuesta', 'Enviar resposta')
} satisfies Record<string, SupportLocalizedText>;

function supportText(locale: Locale, key: keyof typeof SUPPORT_FEEDBACK_TEXT, values?: Record<string, string | number>) {
  let text = resolveDesktopUiLocalizedText(locale, SUPPORT_FEEDBACK_TEXT[key]);
  if (values) {
    for (const [name, value] of Object.entries(values)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

function resolveLocale(value: string | null): Locale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function isSupportTicketType(value: unknown): value is DesktopSupportTicketTypeV1 {
  return value === 'feedback' || value === 'bug' || value === 'question' || value === 'other';
}

function readSupportFeedbackDraft(): SupportFeedbackDraftStorage | null {
  const raw = window.localStorage.getItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SupportFeedbackDraftStorage>;
    return {
      type: isSupportTicketType(parsed.type) ? parsed.type : 'feedback',
      title: typeof parsed.title === 'string' ? parsed.title : '',
      description: typeof parsed.description === 'string' ? parsed.description : ''
    };
  } catch {
    window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
    return null;
  }
}

function writeSupportFeedbackDraft(draft: SupportFeedbackDraftStorage) {
  const hasContent = draft.title.trim() || draft.description.trim();
  if (!hasContent && draft.type === 'feedback') {
    window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY, JSON.stringify(draft));
}

function clearSupportFeedbackDraft() {
  window.localStorage.removeItem(SUPPORT_FEEDBACK_DRAFT_STORAGE_KEY);
}

function normalizeDesktopBridgeError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  return raw
    .replace(/^Error invoking remote method '[^']+':\s*/i, '')
    .replace(/^Error:\s*/i, '')
    .replace(/^TypeError:\s*/i, '')
    .trim() || 'request_failed';
}

function formatSupportAttachmentSize(sizeBytes: number) {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return '-';
  }
  if (sizeBytes >= 1024 * 1024) {
    return `${(sizeBytes / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
}

function formatSupportDate(value: string | null | undefined, locale: Locale) {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(resolveDateTimeLocale(locale), {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function isPreviewableImageAttachment(attachment: DesktopSupportAttachmentV1) {
  return attachment.contentType.toLowerCase().startsWith('image/');
}

function buildSupportFeedbackSubmitInput(input: {
  type: DesktopSupportTicketTypeV1;
  title: string;
  description: string;
  localAttachments: DesktopSupportLocalAttachmentInputV1[];
}): DesktopSupportCreateFeedbackInputV1 {
  return {
    type: input.type,
    title: input.title,
    description: input.description,
    includeDiagnostic: SUPPORT_FEEDBACK_INCLUDE_DIAGNOSTIC,
    includeScreenshot: true,
    localAttachments: input.localAttachments
  };
}

export function SupportFeedbackWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: SupportFeedbackBridgeApi }).kt4Desktop;
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get('locale'));
  const [theme, setTheme] = useState<DesktopWindowTheme>(() => resolveWindowThemeFromLocation());
  const initialDraftRef = useRef(readSupportFeedbackDraft());
  const [activeTab, setActiveTab] = useState<'create' | 'tickets'>('create');
  const [draftType, setDraftType] = useState<DesktopSupportTicketTypeV1>(
    initialDraftRef.current?.type ?? 'feedback'
  );
  const [draftTitle, setDraftTitle] = useState(initialDraftRef.current?.title ?? '');
  const [draftDescription, setDraftDescription] = useState(initialDraftRef.current?.description ?? '');
  const [draftAttachments, setDraftAttachments] = useState<DesktopSupportLocalAttachmentInputV1[]>([]);
  const [tickets, setTickets] = useState<DesktopSupportTicketListResultV1 | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<DesktopSupportTicketDetailV1 | null>(null);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<DesktopSupportLocalAttachmentInputV1[]>([]);
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<DesktopSupportAttachmentPreviewV1 | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const ticketTypeOptions = useMemo(
    () => [
      { value: 'feedback', label: supportText(locale, 'typeFeedback') },
      { value: 'bug', label: supportText(locale, 'typeBug') },
      { value: 'question', label: supportText(locale, 'typeQuestion') },
      { value: 'other', label: supportText(locale, 'typeOther') }
    ],
    [locale]
  );

  const resolveStatusLabel = (status: DesktopSupportTicketStatusV1) => {
    const labels: Record<DesktopSupportTicketStatusV1, keyof typeof SUPPORT_FEEDBACK_TEXT> = {
      open: 'statusOpen',
      processing: 'statusProcessing',
      waiting_user: 'statusWaiting',
      resolved: 'statusResolved',
      closed: 'statusClosed'
    };
    return supportText(locale, labels[status] ?? 'statusOpen');
  };

  const resolveTypeLabel = (type: DesktopSupportTicketTypeV1) => {
    const option = ticketTypeOptions.find((item) => item.value === type);
    return option?.label ?? type;
  };

  const resolveSenderLabel = (senderType: DesktopSupportMessageV1['senderType']) => {
    if (senderType === 'support') {
      return supportText(locale, 'senderSupport');
    }
    if (senderType === 'system') {
      return supportText(locale, 'senderSystem');
    }
    return supportText(locale, 'senderMe');
  };

  const resolveStatusSummary = (ticket: DesktopSupportTicketV1) => {
    if (selectedTicket?.ticket.id === ticket.id) {
      const latestMessage = [...selectedTicket.messages]
        .filter((item) => item.visibility === 'public')
        .at(-1);
      if (latestMessage?.content?.trim()) {
        return `${resolveSenderLabel(latestMessage.senderType)}：${latestMessage.content.trim()}`;
      }
    }

    if (ticket.status === 'waiting_user') {
      return supportText(locale, 'summaryWaiting');
    }
    if (ticket.status === 'processing') {
      return supportText(locale, 'summaryProcessing');
    }
    if (ticket.status === 'resolved') {
      return supportText(locale, 'summaryResolved');
    }
    if (ticket.status === 'closed') {
      return supportText(locale, 'summaryClosed');
    }
    return supportText(locale, 'summarySubmitted');
  };

  const initialSelectedTicketMessage = useMemo(() => {
    if (!selectedTicket) {
      return null;
    }
    return selectedTicket.messages.find((item) => {
      return item.visibility === 'public' &&
        item.senderType === 'user' &&
        item.content.trim() === selectedTicket.ticket.description.trim();
    }) ?? selectedTicket.messages.find((item) => item.visibility === 'public' && item.senderType === 'user') ?? null;
  }, [selectedTicket]);

  const initialSelectedTicketAttachments = useMemo(() => {
    if (!selectedTicket) {
      return [];
    }
    if (initialSelectedTicketMessage?.attachments?.length) {
      return initialSelectedTicketMessage.attachments;
    }
    return (selectedTicket.attachments ?? []).filter((item) => {
      if (!initialSelectedTicketMessage?.id) {
        return true;
      }
      return !item.messageId || item.messageId === initialSelectedTicketMessage.id;
    });
  }, [initialSelectedTicketMessage, selectedTicket]);

  const renderAttachmentList = (
    attachments: DesktopSupportAttachmentV1[] | undefined,
    ticketId?: string
  ) => {
    if (!attachments?.length) {
      return null;
    }
    return (
      <div className="support-ticket-attachments">
        {attachments.map((attachment) => (
          <button
            key={attachment.id}
            className="support-ticket-attachment-chip"
            data-role={attachment.attachmentRole ?? 'user_attachment'}
            data-clickable={ticketId && isPreviewableImageAttachment(attachment) ? 'true' : undefined}
            title={attachment.fileName}
            type="button"
            disabled={!ticketId || !isPreviewableImageAttachment(attachment)}
            onClick={() => {
              if (!bridge || !ticketId || !isPreviewableImageAttachment(attachment)) {
                return;
              }
              setPreviewAttachment(null);
              setPreviewError(null);
              setPreviewLoading(true);
              void bridge.getSupportAttachmentPreview({
                ticketId,
                attachmentId: attachment.id
              })
                .then((preview) => {
                  setPreviewAttachment(preview);
                })
                .catch((previewLoadError) => {
                  setPreviewError(normalizeDesktopBridgeError(previewLoadError));
                })
                .finally(() => {
                  setPreviewLoading(false);
                });
            }}
          >
            <span className="support-ticket-attachment-chip__name">{attachment.fileName}</span>
            <span className="support-ticket-attachment-chip__meta">
              {attachment.attachmentRole === 'system_screenshot'
                ? supportText(locale, 'screenshot')
                : `${formatSupportAttachmentSize(attachment.sizeBytes)}${isPreviewableImageAttachment(attachment) ? ` · ${supportText(locale, 'view')}` : ''}`}
            </span>
          </button>
        ))}
      </div>
    );
  };

  const loadTickets = useCallback(async () => {
    if (!bridge) {
      setError(supportText(locale, 'bridgeUnavailable'));
      return;
    }
    setLoadingTickets(true);
    setError(null);
    try {
      const result = await bridge.listMySupportTickets();
      setTickets(result);
      if (selectedTicket && !result.items.some((item) => item.id === selectedTicket.ticket.id)) {
        setSelectedTicket(null);
      }
    } catch (loadError) {
      setError(normalizeDesktopBridgeError(loadError));
    } finally {
      setLoadingTickets(false);
    }
  }, [bridge, selectedTicket]);

  useEffect(() => {
    document.title = supportText(locale, 'title');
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
    return bridge?.onSupportFeedbackThemeChanged?.((payload) => {
      setTheme(resolveWindowTheme(payload.theme));
    });
  }, [bridge]);

  useEffect(() => {
    document.documentElement.classList.add('support-feedback-scroll-page');
    document.body.classList.add('support-feedback-scroll-page');
    return () => {
      document.documentElement.classList.remove('support-feedback-scroll-page');
      document.body.classList.remove('support-feedback-scroll-page');
    };
  }, []);

  useEffect(() => {
    writeSupportFeedbackDraft({
      type: draftType,
      title: draftTitle,
      description: draftDescription
    });
  }, [draftDescription, draftTitle, draftType]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (!selectedTicket) {
      return;
    }
    markSupportFeedbackTicketSeen(selectedTicket);
  }, [selectedTicket]);

  const handleSelectAttachments = async () => {
    if (!bridge) {
      setError(supportText(locale, 'bridgeUnavailable'));
      return;
    }
    setError(null);
    try {
      const selected = await bridge.selectSupportAttachments();
      setDraftAttachments((current) => {
        const byPath = new Map(current.map((item) => [item.filePath, item] as const));
        for (const item of selected) {
          byPath.set(item.filePath, item);
        }
        return Array.from(byPath.values()).slice(0, 10);
      });
    } catch (selectError) {
      setError(normalizeDesktopBridgeError(selectError));
    }
  };

  const handleSelectReplyAttachments = async () => {
    if (!bridge) {
      setError(supportText(locale, 'bridgeUnavailable'));
      return;
    }
    setError(null);
    try {
      const selected = await bridge.selectSupportAttachments();
      setReplyAttachments((current) => {
        const byPath = new Map(current.map((item) => [item.filePath, item] as const));
        for (const item of selected) {
          byPath.set(item.filePath, item);
        }
        return Array.from(byPath.values()).slice(0, 10);
      });
    } catch (selectError) {
      setError(normalizeDesktopBridgeError(selectError));
    }
  };

  const scrollTicketCardIntoView = (ticketId: string) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const ticketCard = Array.from(document.querySelectorAll<HTMLElement>('.support-ticket-card'))
          .find((item) => item.dataset.supportTicketId === ticketId);
        if (!ticketCard) {
          return;
        }

        const headerHeight = document.querySelector<HTMLElement>('.support-feedback-window__header')
          ?.getBoundingClientRect().height ?? 72;
        const targetTop = Math.max(0, window.scrollY + ticketCard.getBoundingClientRect().top - headerHeight - 10);
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      });
    });
  };

  const handleSubmitTicket = async () => {
    if (!bridge) {
      setError(supportText(locale, 'bridgeUnavailable'));
      return;
    }
    const title = draftTitle.trim();
    const description = draftDescription.trim();
    if (!title || !description) {
      setError(supportText(locale, 'titleRequired'));
      return;
    }
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const detail = await bridge.createSupportTicket(buildSupportFeedbackSubmitInput({
        type: draftType,
        title,
        description,
        localAttachments: draftAttachments
      }));
      clearSupportFeedbackDraft();
      setDraftType('feedback');
      setDraftTitle('');
      setDraftDescription('');
      setDraftAttachments([]);
      setSelectedTicket(detail);
      setActiveTab('tickets');
      setMessage(supportText(locale, 'submitted'));
      await loadTickets();
    } catch (submitError) {
      setError(`${normalizeDesktopBridgeError(submitError)}${supportText(locale, 'draftSaved')}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTicket = async (ticketId: string) => {
    if (!bridge) {
      return;
    }
    if (selectedTicket?.ticket.id === ticketId) {
      setSelectedTicket(null);
      setReplyDraft('');
      setReplyAttachments([]);
      scrollTicketCardIntoView(ticketId);
      return;
    }
    setError(null);
    try {
      setSelectedTicket(await bridge.getMySupportTicket({ ticketId }));
      setReplyAttachments([]);
      setPreviewAttachment(null);
      setPreviewError(null);
    } catch (detailError) {
      setError(normalizeDesktopBridgeError(detailError));
    }
  };

  const handleSubmitReply = async () => {
    if (!bridge || !selectedTicket) {
      return;
    }
    const content = replyDraft.trim();
    if (!content) {
      setError(supportText(locale, 'replyRequired'));
      return;
    }
    setReplySubmitting(true);
    setError(null);
    try {
      setSelectedTicket(await bridge.addMySupportTicketMessage({
        ticketId: selectedTicket.ticket.id,
        message: {
          content,
          localAttachments: replyAttachments
        }
      }));
      setReplyDraft('');
      setReplyAttachments([]);
      await loadTickets();
      setMessage(supportText(locale, 'replyAdded'));
    } catch (replyError) {
      setError(normalizeDesktopBridgeError(replyError));
    } finally {
      setReplySubmitting(false);
    }
  };

  return (
    <ThemedWindowShell className="support-feedback-window-shell" kind="support-feedback" theme={theme}>
      <Modal
        opened={previewLoading || Boolean(previewAttachment) || Boolean(previewError)}
        onClose={() => {
          setPreviewAttachment(null);
          setPreviewError(null);
          setPreviewLoading(false);
        }}
        title={previewAttachment?.fileName ?? supportText(locale, 'imagePreview')}
        centered
        size="auto"
      >
        {previewLoading ? (
          <Text size="sm" c="dimmed">{supportText(locale, 'loadingImage')}</Text>
        ) : null}
        {previewError ? (
          <Text size="sm" c="red">{previewError}</Text>
        ) : null}
        {previewAttachment ? (
          <Image
            src={previewAttachment.url}
            alt={previewAttachment.fileName}
            fit="contain"
            mah="70vh"
            maw="78vw"
          />
        ) : null}
      </Modal>
      <section className="support-feedback-window" role="dialog" aria-modal="true" aria-label={supportText(locale, 'title')}>
        <header className="support-feedback-window__header window-drag-region">
          <div className="support-feedback-window__heading">
            <span className="support-feedback-window__icon" aria-hidden="true"><IconLifebuoy size={18} /></span>
            <div>
              <h1>{supportText(locale, 'title')}</h1>
              <p>{supportText(locale, 'subtitle')}</p>
            </div>
          </div>
          <button type="button" className="support-feedback-window__close window-no-drag" onClick={() => window.close()} aria-label={supportText(locale, 'close')}>
            <IconX size={16} />
          </button>
        </header>
        <main className="support-feedback-window__body window-no-drag">
          <Tabs value={activeTab} onChange={(value) => setActiveTab(value === 'tickets' ? 'tickets' : 'create')}>
            <Tabs.List>
              <Tabs.Tab value="create">{supportText(locale, 'tabCreate')}</Tabs.Tab>
              <Tabs.Tab value="tickets">{supportText(locale, 'tabTickets')}</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="create" pt="md">
              <Stack gap="md" className="support-feedback-form">
                <Select
                  label={supportText(locale, 'fieldType')}
                  data={ticketTypeOptions}
                  value={draftType}
                  onChange={(value) => setDraftType((value as DesktopSupportTicketTypeV1 | null) ?? 'feedback')}
                  classNames={themedFieldClassNames}
                  allowDeselect={false}
                />
                <TextInput
                  label={supportText(locale, 'fieldTitle')}
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.currentTarget.value)}
                  placeholder={supportText(locale, 'titlePlaceholder')}
                  classNames={themedFieldClassNames}
                />
                <Textarea
                  label={supportText(locale, 'fieldDescription')}
                  value={draftDescription}
                  onChange={(event) => setDraftDescription(event.currentTarget.value)}
                  placeholder={supportText(locale, 'descriptionPlaceholder')}
                  minRows={5}
                  autosize
                  classNames={themedFieldClassNames}
                />
                <Paper withBorder className="support-feedback-attachments">
                  <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                    <Stack gap={2}>
                      <Text size="sm" fw={700}>{supportText(locale, 'attachments')}</Text>
                      <Text size="sm" c="dimmed">
                        {supportText(locale, 'attachmentsHint')}
                      </Text>
                    </Stack>
                    <Button
                      size="xs"
                      variant="default"
                      leftSection={<IconPaperclip size={14} />}
                      disabled={submitting || draftAttachments.length >= 10}
                      onClick={() => void handleSelectAttachments()}
                    >
                      {supportText(locale, 'add')}
                    </Button>
                  </Group>
                  {draftAttachments.length > 0 ? (
                    <Stack gap={6} mt="sm" className="support-feedback-attachment-list">
                      {draftAttachments.map((attachment) => (
                        <Group key={attachment.id} justify="space-between" align="center" gap="sm" wrap="nowrap" className="support-feedback-attachment-row">
                          <Box className="support-feedback-attachment-row__main">
                            <Text size="sm" fw={700} truncate>{attachment.fileName}</Text>
                            <Text size="xs" c="dimmed">
                              {attachment.contentType} · {formatSupportAttachmentSize(attachment.sizeBytes)}
                            </Text>
                          </Box>
                          <ActionIcon
                            size="sm"
                            variant="subtle"
                            color="gray"
                            aria-label={supportText(locale, 'removeAttachment')}
                            onClick={() => setDraftAttachments((current) => current.filter((item) => item.id !== attachment.id))}
                          >
                            <IconX size={14} />
                          </ActionIcon>
                        </Group>
                      ))}
                    </Stack>
                  ) : null}
                </Paper>
                {error ? <Text c="red" size="sm">{error}</Text> : null}
                {message ? <Text c="green" size="sm">{message}</Text> : null}
                <Group justify="flex-end" gap="sm">
                  <Button variant="default" onClick={() => window.close()}>
                    {supportText(locale, 'cancel')}
                  </Button>
                  <Button
                    leftSection={<IconLifebuoy size={16} />}
                    loading={submitting}
                    disabled={!draftTitle.trim() || !draftDescription.trim()}
                    onClick={() => void handleSubmitTicket()}
                  >
                    {supportText(locale, 'submitFeedback')}
                  </Button>
                </Group>
              </Stack>
            </Tabs.Panel>
            <Tabs.Panel value="tickets" pt="md">
              <Stack gap="sm">
                <Group justify="space-between" align="center">
                  <Text fw={700}>{supportText(locale, 'myTickets')}</Text>
                  <Button size="xs" variant="default" leftSection={<IconRefresh size={14} />} loading={loadingTickets} onClick={() => void loadTickets()}>
                    {supportText(locale, 'refresh')}
                  </Button>
                </Group>
                {error ? <Text c="red" size="sm">{error}</Text> : null}
                {message ? <Text c="green" size="sm">{message}</Text> : null}
                <Box className="support-ticket-timeline">
                  {(tickets?.items ?? []).length === 0 ? (
                    <Text c="dimmed" size="sm">
                      {loadingTickets
                        ? supportText(locale, 'loading')
                        : supportText(locale, 'emptyTickets')}
                    </Text>
                ) : (
                  (tickets?.items ?? []).map((ticket) => (
                      <article
                        key={ticket.id}
                        className="support-ticket-card"
                        data-support-ticket-id={ticket.id}
                        data-expanded={selectedTicket?.ticket.id === ticket.id ? 'true' : undefined}
                      >
                        <button
                          type="button"
                          className="support-ticket-row"
                          data-active={selectedTicket?.ticket.id === ticket.id ? 'true' : undefined}
                          onClick={() => void handleToggleTicket(ticket.id)}
                        >
                          <span className="support-ticket-row__status-dot" data-status={ticket.status} aria-hidden="true" />
                          <span className="support-ticket-row__main">
                            <span className="support-ticket-row__title">{ticket.title}</span>
                            <span className="support-ticket-row__meta">
                              {resolveTypeLabel(ticket.type)} · {ticket.ticketNo || ticket.id} · {formatSupportDate(ticket.updatedAt, locale)}
                            </span>
                            <span className="support-ticket-row__summary">{resolveStatusSummary(ticket)}</span>
                          </span>
                          <span className="support-ticket-row__side">
                            <Badge variant="light">{resolveStatusLabel(ticket.status)}</Badge>
                            <span className="support-ticket-row__chevron" aria-hidden="true" />
                          </span>
                        </button>
                        {selectedTicket?.ticket.id === ticket.id ? (
                          <div className="support-ticket-thread">
                            <div className="support-ticket-thread__inner">
                              <div className="support-ticket-thread__meta">
                                <span>{resolveTypeLabel(selectedTicket.ticket.type)}</span>
                                <span>{resolveStatusLabel(selectedTicket.ticket.status)}</span>
                                <span>{selectedTicket.ticket.ticketNo || selectedTicket.ticket.id}</span>
                                <span>
                                  {supportText(locale, 'created')} {formatSupportDate(selectedTicket.ticket.createdAt, locale)}
                                </span>
                              </div>
                              <div className="support-ticket-message-list">
                                <Box className="support-ticket-message" data-sender="user">
                                  <div className="support-ticket-message__head">
                                    <span>{supportText(locale, 'myFeedback')}</span>
                                    <span>{formatSupportDate(selectedTicket.ticket.createdAt, locale)}</span>
                                  </div>
                                  <Text size="sm">{selectedTicket.ticket.description}</Text>
                                  {renderAttachmentList(initialSelectedTicketAttachments, selectedTicket.ticket.id)}
                                </Box>
                                {selectedTicket.messages
                                  .filter((item) => {
                                    if (item.visibility !== 'public') {
                                      return false;
                                    }
                                    return !(initialSelectedTicketMessage && item.id === initialSelectedTicketMessage.id);
                                  })
                                  .map((item) => (
                                    <Box key={item.id} className="support-ticket-message" data-sender={item.senderType}>
                                      <div className="support-ticket-message__head">
                                        <span>{resolveSenderLabel(item.senderType)}</span>
                                        <span>{formatSupportDate(item.createdAt, locale)}</span>
                                      </div>
                                      <Text size="sm">{item.content}</Text>
                                      {renderAttachmentList(item.attachments, selectedTicket.ticket.id)}
                                    </Box>
                                  ))}
                              </div>
                              {selectedTicket.ticket.status === 'closed' || selectedTicket.ticket.status === 'resolved' ? (
                                <div className="support-ticket-closed-note">
                                  {supportText(locale, 'closedNote')}
                                </div>
                              ) : (
                                <Stack gap="xs" className="support-ticket-reply">
                                  <Textarea
                                    label={supportText(locale, 'addReply')}
                                    value={replyDraft}
                                    onChange={(event) => setReplyDraft(event.currentTarget.value)}
                                    placeholder={supportText(locale, 'replyPlaceholder')}
                                    minRows={3}
                                    autosize
                                    classNames={themedFieldClassNames}
                                  />
                                  <Paper withBorder className="support-feedback-attachments support-feedback-attachments--reply">
                                    <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                                      <Stack gap={2}>
                                        <Text size="sm" fw={700}>{supportText(locale, 'optionalAttachments')}</Text>
                                        <Text size="sm" c="dimmed">
                                          {supportText(locale, 'replyAttachmentsHint')}
                                        </Text>
                                      </Stack>
                                      <Button
                                        size="xs"
                                        variant="default"
                                        leftSection={<IconPaperclip size={14} />}
                                        disabled={replySubmitting || replyAttachments.length >= 10}
                                        onClick={() => void handleSelectReplyAttachments()}
                                      >
                                        {replyAttachments.length > 0
                                          ? supportText(locale, 'addMore')
                                          : supportText(locale, 'addAttachment')}
                                      </Button>
                                    </Group>
                                    {replyAttachments.length > 0 ? (
                                      <Stack gap={6} mt="sm" className="support-feedback-attachment-list">
                                        {replyAttachments.map((attachment) => (
                                          <Group key={attachment.id} justify="space-between" align="center" gap="sm" wrap="nowrap" className="support-feedback-attachment-row">
                                            <Box className="support-feedback-attachment-row__main">
                                              <Text size="sm" fw={700} truncate>{attachment.fileName}</Text>
                                              <Text size="xs" c="dimmed">
                                                {attachment.contentType} · {formatSupportAttachmentSize(attachment.sizeBytes)}
                                              </Text>
                                            </Box>
                                            <ActionIcon
                                              size="sm"
                                              variant="subtle"
                                              color="gray"
                                              aria-label={supportText(locale, 'removeAttachment')}
                                              onClick={() => setReplyAttachments((current) => current.filter((item) => item.id !== attachment.id))}
                                            >
                                              <IconX size={14} />
                                            </ActionIcon>
                                          </Group>
                                        ))}
                                      </Stack>
                                    ) : null}
                                  </Paper>
                                  <Group justify="flex-end">
                                    <Button size="xs" loading={replySubmitting} disabled={!replyDraft.trim()} onClick={() => void handleSubmitReply()}>
                                      {supportText(locale, 'sendReply')}
                                    </Button>
                                  </Group>
                                </Stack>
                              )}
                            </div>
                          </div>
                        ) : null}
                      </article>
                    ))
                  )}
                </Box>
              </Stack>
            </Tabs.Panel>
          </Tabs>
        </main>
      </section>
    </ThemedWindowShell>
  );
}
