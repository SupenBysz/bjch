import {
  normalizeDesktopUiLocale,
  resolveDesktopUiLocalizedText,
  type DesktopUiLocalizedText,
} from './i18n/locales';
import { resolveDefaultBurmeseTextFromPair } from './i18n/default-burmese-text';
import { type CSSProperties, useEffect, useState } from "react";
import { IconRefresh, IconSettings, IconX } from "@tabler/icons-react";
import type {
  DesktopBusinessDnsModeV1,
  DesktopBusinessDnsPreferenceV1,
  DesktopBusinessDnsProviderIdV1,
  DesktopLocalPersistenceSnapshotV1,
  DesktopSocialProxyConfigV1,
  DesktopSocialProxyProtocolV1,
} from "@kt4/contracts";
import {
  ThemedWindowShell,
  resolveWindowThemeFromLocation,
  type DesktopWindowTheme,
} from "./components/shared/window-appearance";

export type ProxySettingsLocale = import('./i18n/locales').DesktopUiLocale;
export type ProxySettingsWindowPanel = "login-proxy" | "proxy" | "business-dns";

type LoginProxyConfig = {
  enabled: boolean;
  protocol: "http" | "https" | "socks5";
  host: string;
  port: string;
  username: string;
  password: string;
};

type SocialProxyDraft = {
  id?: string;
  name: string;
  protocol: DesktopSocialProxyProtocolV1;
  host: string;
  port: string;
  username: string;
  password: string;
  preservePassword: boolean;
  enabled: boolean;
  remark: string;
};

export type ProxySettingsBridgeApi = {
  getLocalPersistenceSnapshot(): Promise<DesktopLocalPersistenceSnapshotV1>;
  getLoginProxyConfig?(): Promise<LoginProxyConfig>;
  setLoginProxyConfig?(args: LoginProxyConfig): Promise<LoginProxyConfig>;
  setDefaultProxyAssignmentMode(
    mode: "direct" | "auto",
  ): Promise<DesktopLocalPersistenceSnapshotV1>;
  setBusinessDnsMode(mode: DesktopBusinessDnsModeV1): Promise<DesktopLocalPersistenceSnapshotV1>;
  setBusinessDnsProvider(providerId: DesktopBusinessDnsProviderIdV1): Promise<DesktopLocalPersistenceSnapshotV1>;
  refreshBusinessDnsProbe(): Promise<DesktopLocalPersistenceSnapshotV1>;
  upsertSocialProxyConfig(args: {
    id?: string;
    name: string;
    protocol: DesktopSocialProxyProtocolV1;
    host: string;
    port: number;
    username?: string | null;
    password?: string | null;
    preservePassword?: boolean;
    enabled?: boolean;
    remark?: string | null;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  deleteSocialProxyConfig(args: {
    id: string;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  setSocialProxyEnabled(args: {
    id: string;
    enabled: boolean;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
  testSocialProxyConfig(args: {
    id: string;
  }): Promise<DesktopLocalPersistenceSnapshotV1>;
};

const LOGIN_PROXY_STORAGE_KEY = "kt4-desktop-login-proxy";
const LEGACY_LOGIN_PROXY_STORAGE_KEY = "kt4-desktop-login-proxy";

const DEFAULT_PROXY_CONFIG: LoginProxyConfig = {
  enabled: false,
  protocol: "http",
  host: "",
  port: "",
  username: "",
  password: "",
};

const DEFAULT_SOCIAL_PROXY_DRAFT: SocialProxyDraft = {
  name: "",
  protocol: "http",
  host: "",
  port: "",
  username: "",
  password: "",
  preservePassword: false,
  enabled: true,
  remark: "",
};

const DEFAULT_BUSINESS_DNS_PREFERENCE: DesktopBusinessDnsPreferenceV1 = {
  mode: "auto",
  selectedProviderId: null,
  recommendedProviderId: null,
  lastCheckedAt: null,
  lastError: null,
  results: [],
};

type ProxyWindowCopyKey =
  | "title"
  | "subtitle"
  | "network"
  | "enabled"
  | "enabledStatus"
  | "disabledStatus"
  | "toggle"
  | "connection"
  | "protocol"
  | "host"
  | "port"
  | "username"
  | "password"
  | "hostPlaceholder"
  | "defaultStrategy"
  | "businessDnsTitle"
  | "businessDnsDescription"
  | "businessDnsMode"
  | "businessDnsOff"
  | "businessDnsAuto"
  | "businessDnsEnabled"
  | "businessDnsOffDescription"
  | "businessDnsAutoDescription"
  | "businessDnsEnabledDescription"
  | "businessDnsDetection"
  | "refreshDetection"
  | "detecting"
  | "recentDetection"
  | "notDetected"
  | "recommended"
  | "normal"
  | "slow"
  | "timeout"
  | "unavailable"
  | "businessDnsSelectionHintAuto"
  | "businessDnsSelectionHintEnabled"
  | "businessDnsRefreshFailed"
  | "directDefault"
  | "autoDefault"
  | "proxyName"
  | "proxyNamePlaceholder"
  | "addProxy"
  | "updateProxy"
  | "newProxy"
  | "edit"
  | "delete"
  | "test"
  | "enable"
  | "disable"
  | "checkStatus"
  | "noProxy"
  | "noProxyHint"
  | "listName"
  | "listEndpoint"
  | "listStatus"
  | "listActions"
  | "optional"
  | "cancel"
  | "save"
  | "settings"
  | "remark"
  | "invalidProxy"
  | "saveFailed"
  | "deleteFailed"
  | "testFailed"
  | "failed"
  | "checking"
  | "unchecked"
  | "ok"
  | "closeProxySettings";

type ProxyWindowCopy = Record<ProxyWindowCopyKey, string>;

function resolveProxySettingsWindowPanel(value: string | null): ProxySettingsWindowPanel {
  if (value === "proxy" || value === "business-dns") {
    return value;
  }
  return "login-proxy";
}

function proxyText(
  zhCN: string,
  enUS: string,
  zhTW: string,
  jaJP: string,
  koKR: string,
  thTH: string,
  viVN: string,
  idID: string,
  esES: string,
  ptBR: string,
): DesktopUiLocalizedText {
  return {
    "zh-CN": zhCN,
    "en-US": enUS,
    "zh-TW": zhTW,
    "ja-JP": jaJP,
    "ko-KR": koKR,
    "th-TH": thTH,
    "vi-VN": viVN,
    "id-ID": idID,
    my: resolveDefaultBurmeseTextFromPair(zhCN, enUS) ?? enUS,
    "es-ES": esES,
    "pt-BR": ptBR,
  };
}

const PROXY_WINDOW_TEXT = {
  title: proxyText("代理设置", "Proxy Settings", "代理設定", "プロキシ設定", "프록시 설정", "ตั้งค่าพร็อกซี", "Cài đặt proxy", "Pengaturan proksi", "Ajustes de proxy", "Configurações de proxy"),
  subtitle: proxyText("配置业务 DNS 优化、社交代理和连接检测。", "Configure business DNS optimization, social proxies, and connection checks.", "設定業務 DNS 優化、社交代理與連線檢測。", "業務 DNS 最適化、ソーシャルプロキシ、接続確認を設定します。", "업무 DNS 최적화, 소셜 프록시, 연결 검사를 설정합니다.", "ตั้งค่า DNS ธุรกิจ พร็อกซีโซเชียล และการตรวจเชื่อมต่อ", "Cấu hình DNS nghiệp vụ, proxy mạng xã hội và kiểm tra kết nối.", "Konfigurasi DNS bisnis, proksi sosial, dan cek koneksi.", "Configura DNS de negocio, proxies sociales y comprobación de conexión.", "Configure DNS de negócios, proxies sociais e verificação de conexão."),
  network: proxyText("代理设置", "Proxy Settings", "代理設定", "プロキシ設定", "프록시 설정", "ตั้งค่าพร็อกซี", "Cài đặt proxy", "Pengaturan proksi", "Ajustes de proxy", "Configurações de proxy"),
  enabled: proxyText("启用代理", "Enable Proxy", "啟用代理", "プロキシを有効化", "프록시 사용", "เปิดใช้พร็อกซี", "Bật proxy", "Aktifkan proksi", "Activar proxy", "Ativar proxy"),
  enabledStatus: proxyText("已启用", "Enabled", "已啟用", "有効", "사용 중", "เปิดใช้แล้ว", "Đã bật", "Aktif", "Activado", "Ativado"),
  disabledStatus: proxyText("未启用", "Disabled", "未啟用", "無効", "사용 안 함", "ปิดอยู่", "Đã tắt", "Nonaktif", "Desactivado", "Desativado"),
  toggle: proxyText("代理开关", "Proxy toggle", "代理開關", "プロキシ切替", "프록시 전환", "สวิตช์พร็อกซี", "Công tắc proxy", "Sakelar proksi", "Interruptor de proxy", "Alternar proxy"),
  connection: proxyText("连接配置", "Connection", "連線設定", "接続設定", "연결 설정", "การเชื่อมต่อ", "Kết nối", "Koneksi", "Conexión", "Conexão"),
  protocol: proxyText("代理协议", "Proxy Protocol", "代理協議", "プロキシ方式", "프록시 프로토콜", "โปรโตคอลพร็อกซี", "Giao thức proxy", "Protokol proksi", "Protocolo proxy", "Protocolo do proxy"),
  host: proxyText("代理地址", "Proxy Host", "代理地址", "プロキシホスト", "프록시 호스트", "โฮสต์พร็อกซี", "Máy chủ proxy", "Host proksi", "Host proxy", "Host do proxy"),
  port: proxyText("端口", "Proxy Port", "端口", "ポート", "포트", "พอร์ต", "Cổng", "Port", "Puerto", "Porta"),
  username: proxyText("用户名", "Username", "使用者名稱", "ユーザー名", "사용자 이름", "ชื่อผู้ใช้", "Tên người dùng", "Nama pengguna", "Usuario", "Usuário"),
  password: proxyText("密码", "Password", "密碼", "パスワード", "비밀번호", "รหัสผ่าน", "Mật khẩu", "Kata sandi", "Contraseña", "Senha"),
  hostPlaceholder: proxyText("请输入代理地址", "Enter proxy host", "請輸入代理地址", "プロキシホストを入力", "프록시 호스트 입력", "ป้อนโฮสต์พร็อกซี", "Nhập máy chủ proxy", "Masukkan host proksi", "Introduce el host proxy", "Informe o host do proxy"),
  defaultStrategy: proxyText("新端口默认策略", "Default strategy for new ports", "新端口預設策略", "新規ポートの既定策略", "새 포트 기본 전략", "กลยุทธ์เริ่มต้นสำหรับพอร์ตใหม่", "Chiến lược mặc định cho cổng mới", "Strategi default port baru", "Estrategia predeterminada para puertos nuevos", "Estratégia padrão para novas portas"),
  businessDnsTitle: proxyText("业务 DNS 优化", "Business DNS Optimization", "業務 DNS 優化", "業務 DNS 最適化", "업무 DNS 최적화", "เพิ่มประสิทธิภาพ DNS ธุรกิจ", "Tối ưu DNS nghiệp vụ", "Optimasi DNS bisnis", "Optimización DNS de negocio", "Otimização DNS de negócios"),
  businessDnsDescription: proxyText("仅优化客户端访问业务服务时的 DNS 解析，不影响社交平台网页访问。", "Only optimizes DNS for business services. Social web pages are not affected.", "僅優化客戶端訪問業務服務時的 DNS 解析，不影響社交平台網頁訪問。", "業務サービスへの DNS 解決のみ最適化し、ソーシャルページには影響しません。", "업무 서비스 DNS만 최적화하며 소셜 웹에는 영향을 주지 않습니다.", "ปรับ DNS เฉพาะบริการธุรกิจ ไม่กระทบเว็บโซเชียล", "Chỉ tối ưu DNS dịch vụ nghiệp vụ, không ảnh hưởng trang mạng xã hội.", "Hanya mengoptimalkan DNS layanan bisnis, tidak memengaruhi web sosial.", "Solo optimiza DNS de servicios; no afecta páginas sociales.", "Otimiza apenas DNS de serviços, sem afetar páginas sociais."),
  businessDnsMode: proxyText("优化模式", "Mode", "優化模式", "モード", "모드", "โหมด", "Chế độ", "Mode", "Modo", "Modo"),
  businessDnsOff: proxyText("关闭", "Off", "關閉", "オフ", "끄기", "ปิด", "Tắt", "Mati", "Desactivado", "Desativado"),
  businessDnsAuto: proxyText("自动", "Auto", "自動", "自動", "자동", "อัตโนมัติ", "Tự động", "Otomatis", "Automático", "Automático"),
  businessDnsEnabled: proxyText("启用", "Enabled", "啟用", "有効", "사용", "เปิดใช้", "Bật", "Aktif", "Activado", "Ativado"),
  businessDnsOffDescription: proxyText("使用系统默认 DNS，不进行业务 DNS 优化。", "Use system DNS without business DNS optimization.", "使用系統預設 DNS，不進行業務 DNS 優化。", "システム DNS を使用し、最適化しません。", "시스템 DNS를 사용하고 최적화하지 않습니다.", "ใช้ DNS ระบบ ไม่ปรับ DNS ธุรกิจ", "Dùng DNS hệ thống, không tối ưu DNS nghiệp vụ.", "Gunakan DNS sistem tanpa optimasi.", "Usa DNS del sistema sin optimización.", "Usa DNS do sistema sem otimização."),
  businessDnsAutoDescription: proxyText("自动检测业务连接质量，并选择当前更稳定的 DNS 服务。", "Detect business connection quality and select the most stable DNS automatically.", "自動檢測業務連線品質，並選擇目前更穩定的 DNS 服務。", "接続品質を検出し、安定した DNS を自動選択します。", "업무 연결 품질을 감지하고 안정적인 DNS를 자동 선택합니다.", "ตรวจคุณภาพและเลือก DNS ที่เสถียรกว่าอัตโนมัติ", "Tự kiểm tra và chọn DNS ổn định hơn.", "Deteksi otomatis dan pilih DNS lebih stabil.", "Detecta y elige el DNS más estable.", "Detecta e escolhe o DNS mais estável."),
  businessDnsEnabledDescription: proxyText("手动指定业务 DNS 服务。若所选服务异常，客户端会临时使用备用解析保障连接。", "Manually choose a business DNS provider. The client may temporarily fall back when it fails.", "手動指定業務 DNS 服務。若所選服務異常，客戶端會臨時使用備用解析保障連線。", "DNS を手動指定します。異常時は一時的に代替解析を使用します。", "DNS를 직접 지정하며 실패 시 임시 대체 해석을 사용합니다.", "เลือก DNS เอง หากผิดปกติจะใช้สำรองชั่วคราว", "Chọn DNS thủ công; lỗi sẽ tạm dùng dự phòng.", "Pilih DNS manual; gagal akan memakai cadangan sementara.", "Elige DNS manual; si falla usa reserva temporal.", "Escolha DNS manual; se falhar usa reserva temporária."),
  businessDnsDetection: proxyText("业务 DNS 检测", "Business DNS Check", "業務 DNS 檢測", "業務 DNS 確認", "업무 DNS 검사", "ตรวจ DNS ธุรกิจ", "Kiểm tra DNS nghiệp vụ", "Cek DNS bisnis", "Comprobación DNS", "Verificação DNS"),
  refreshDetection: proxyText("刷新检测", "Refresh Check", "刷新檢測", "再確認", "새로 검사", "ตรวจใหม่", "Kiểm tra lại", "Periksa ulang", "Actualizar", "Atualizar"),
  detecting: proxyText("检测中", "Checking", "檢測中", "確認中", "검사 중", "กำลังตรวจ", "Đang kiểm tra", "Memeriksa", "Comprobando", "Verificando"),
  recentDetection: proxyText("最近检测", "Last checked", "最近檢測", "最終確認", "최근 검사", "ตรวจล่าสุด", "Lần kiểm tra gần nhất", "Terakhir diperiksa", "Última comprobación", "Última verificação"),
  notDetected: proxyText("未检测", "Not checked", "未檢測", "未確認", "미검사", "ยังไม่ตรวจ", "Chưa kiểm tra", "Belum diperiksa", "Sin comprobar", "Não verificado"),
  recommended: proxyText("推荐", "Recommended", "推薦", "推奨", "추천", "แนะนำ", "Khuyến nghị", "Direkomendasikan", "Recomendado", "Recomendado"),
  normal: proxyText("正常", "OK", "正常", "正常", "정상", "ปกติ", "Bình thường", "Normal", "Normal", "Normal"),
  slow: proxyText("较慢", "Slow", "較慢", "遅い", "느림", "ช้า", "Chậm", "Lambat", "Lento", "Lento"),
  timeout: proxyText("超时", "Timeout", "逾時", "タイムアウト", "시간 초과", "หมดเวลา", "Quá thời gian", "Timeout", "Tiempo agotado", "Tempo esgotado"),
  unavailable: proxyText("不可用", "Unavailable", "不可用", "利用不可", "사용 불가", "ใช้ไม่ได้", "Không khả dụng", "Tidak tersedia", "No disponible", "Indisponível"),
  businessDnsSelectionHintAuto: proxyText("自动模式会勾选当前最佳结果。", "Auto mode selects the best result.", "自動模式會勾選目前最佳結果。", "自動モードは最適結果を選択します。", "자동 모드는 최적 결과를 선택합니다.", "โหมดอัตโนมัติจะเลือกผลดีที่สุด", "Tự động sẽ chọn kết quả tốt nhất.", "Mode otomatis memilih hasil terbaik.", "El modo automático elige el mejor resultado.", "O modo automático escolhe o melhor resultado."),
  businessDnsSelectionHintEnabled: proxyText("启用模式可手动选择可用厂商。", "Enabled mode lets you choose an available provider.", "啟用模式可手動選擇可用廠商。", "有効モードでは利用可能な事業者を選択できます。", "사용 모드에서는 사용 가능한 제공자를 선택할 수 있습니다.", "โหมดเปิดใช้เลือกผู้ให้บริการได้", "Chế độ bật cho phép chọn nhà cung cấp.", "Mode aktif dapat memilih penyedia.", "El modo activado permite elegir proveedor.", "O modo ativado permite escolher provedor."),
  businessDnsRefreshFailed: proxyText("业务 DNS 检测失败", "Business DNS check failed", "業務 DNS 檢測失敗", "業務 DNS 確認失敗", "업무 DNS 검사 실패", "ตรวจ DNS ล้มเหลว", "Kiểm tra DNS thất bại", "Cek DNS gagal", "Error de comprobación DNS", "Falha na verificação DNS"),
  directDefault: proxyText("默认直连", "Direct by default", "預設直連", "既定で直結", "기본 직결", "เชื่อมต่อตรงเป็นค่าเริ่มต้น", "Mặc định kết nối trực tiếp", "Default langsung", "Directo por defecto", "Direto por padrão"),
  autoDefault: proxyText("默认自动分配", "Auto assign by default", "預設自動分配", "既定で自動割り当て", "기본 자동 할당", "จัดสรรอัตโนมัติเป็นค่าเริ่มต้น", "Mặc định tự động phân bổ", "Default otomatis", "Asignar automáticamente por defecto", "Atribuição automática por padrão"),
  proxyName: proxyText("配置名称", "Config name", "設定名稱", "設定名", "설정 이름", "ชื่อการตั้งค่า", "Tên cấu hình", "Nama konfigurasi", "Nombre de configuración", "Nome da configuração"),
  proxyNamePlaceholder: proxyText("例如 香港 HTTP 01", "e.g. Hong Kong HTTP 01", "例如 香港 HTTP 01", "例: Hong Kong HTTP 01", "예: Hong Kong HTTP 01", "เช่น Hong Kong HTTP 01", "Ví dụ Hong Kong HTTP 01", "mis. Hong Kong HTTP 01", "p. ej. Hong Kong HTTP 01", "ex.: Hong Kong HTTP 01"),
  addProxy: proxyText("添加代理", "Add proxy", "新增代理", "プロキシを追加", "프록시 추가", "เพิ่มพร็อกซี", "Thêm proxy", "Tambah proksi", "Añadir proxy", "Adicionar proxy"),
  updateProxy: proxyText("更新代理", "Update proxy", "更新代理", "プロキシを更新", "프록시 업데이트", "อัปเดตพร็อกซี", "Cập nhật proxy", "Perbarui proksi", "Actualizar proxy", "Atualizar proxy"),
  newProxy: proxyText("新建", "New", "新增", "新規", "새로 만들기", "ใหม่", "Tạo mới", "Baru", "Nuevo", "Novo"),
  edit: proxyText("编辑", "Edit", "編輯", "編集", "편집", "แก้ไข", "Sửa", "Edit", "Editar", "Editar"),
  delete: proxyText("删除", "Delete", "刪除", "削除", "삭제", "ลบ", "Xóa", "Hapus", "Eliminar", "Excluir"),
  test: proxyText("测试", "Test", "測試", "テスト", "테스트", "ทดสอบ", "Kiểm tra", "Tes", "Probar", "Testar"),
  enable: proxyText("启用", "Enable", "啟用", "有効化", "사용", "เปิดใช้", "Bật", "Aktifkan", "Activar", "Ativar"),
  disable: proxyText("停用", "Disable", "停用", "無効化", "사용 안 함", "ปิดใช้", "Tắt", "Nonaktifkan", "Desactivar", "Desativar"),
  checkStatus: proxyText("检测", "Checking", "檢測", "確認中", "확인 중", "กำลังตรวจสอบ", "Đang kiểm tra", "Memeriksa", "Comprobando", "Verificando"),
  noProxy: proxyText("暂无代理配置", "No proxy config", "暫無代理設定", "プロキシ設定なし", "프록시 설정 없음", "ยังไม่มีการตั้งค่าพร็อกซี", "Chưa có cấu hình proxy", "Belum ada konfigurasi proksi", "Sin configuración de proxy", "Nenhuma configuração de proxy"),
  noProxyHint: proxyText("", "", "", "", "", "", "", "", "", ""),
  listName: proxyText("名称", "Name", "名稱", "名前", "이름", "ชื่อ", "Tên", "Nama", "Nombre", "Nome"),
  listEndpoint: proxyText("代理地址", "Endpoint", "代理地址", "接続先", "엔드포인트", "ปลายทาง", "Điểm kết nối", "Endpoint", "Endpoint", "Endpoint"),
  listStatus: proxyText("状态", "Status", "狀態", "状態", "상태", "สถานะ", "Trạng thái", "Status", "Estado", "Status"),
  listActions: proxyText("操作", "Actions", "操作", "操作", "작업", "การทำงาน", "Thao tác", "Aksi", "Acciones", "Ações"),
  optional: proxyText("可选", "Optional", "可選", "任意", "선택", "ไม่บังคับ", "Tùy chọn", "Opsional", "Opcional", "Opcional"),
  cancel: proxyText("取消", "Cancel", "取消", "キャンセル", "취소", "ยกเลิก", "Hủy", "Batal", "Cancelar", "Cancelar"),
  save: proxyText("保存", "Save", "儲存", "保存", "저장", "บันทึก", "Lưu", "Simpan", "Guardar", "Salvar"),
  settings: proxyText("设置", "Settings", "設定", "設定", "설정", "ตั้งค่า", "Cài đặt", "Pengaturan", "Ajustes", "Configurações"),
  remark: proxyText("备注", "Remark", "備註", "メモ", "비고", "หมายเหตุ", "Ghi chú", "Catatan", "Nota", "Observação"),
  invalidProxy: proxyText("代理地址或端口不正确", "Invalid proxy host or port", "代理地址或端口不正確", "プロキシホストまたはポートが不正です", "프록시 호스트 또는 포트가 올바르지 않습니다", "โฮสต์หรือพอร์ตพร็อกซีไม่ถูกต้อง", "Máy chủ hoặc cổng proxy không hợp lệ", "Host atau port proksi tidak valid", "Host o puerto proxy no válido", "Host ou porta do proxy inválidos"),
  saveFailed: proxyText("代理保存失败", "Failed to save proxy", "代理儲存失敗", "プロキシの保存に失敗しました", "프록시 저장 실패", "บันทึกพร็อกซีไม่สำเร็จ", "Lưu proxy thất bại", "Gagal menyimpan proksi", "No se pudo guardar el proxy", "Falha ao salvar o proxy"),
  deleteFailed: proxyText("代理删除失败", "Failed to delete proxy", "代理刪除失敗", "プロキシの削除に失敗しました", "프록시 삭제 실패", "ลบพร็อกซีไม่สำเร็จ", "Xóa proxy thất bại", "Gagal menghapus proksi", "No se pudo eliminar el proxy", "Falha ao excluir o proxy"),
  testFailed: proxyText("代理检测失败", "Failed to test proxy", "代理檢測失敗", "プロキシのテストに失敗しました", "프록시 테스트 실패", "ทดสอบพร็อกซีไม่สำเร็จ", "Kiểm tra proxy thất bại", "Gagal menguji proksi", "No se pudo probar el proxy", "Falha ao testar o proxy"),
  failed: proxyText("连接失败", "Failed", "連線失敗", "接続失敗", "연결 실패", "เชื่อมต่อล้มเหลว", "Kết nối thất bại", "Gagal", "Falló", "Falhou"),
  checking: proxyText("检测中", "Checking", "檢測中", "確認中", "확인 중", "กำลังตรวจสอบ", "Đang kiểm tra", "Memeriksa", "Comprobando", "Verificando"),
  unchecked: proxyText("未检测", "Unchecked", "未檢測", "未確認", "미확인", "ยังไม่ตรวจสอบ", "Chưa kiểm tra", "Belum diperiksa", "Sin comprobar", "Não verificado"),
  ok: proxyText("可用", "OK", "可用", "利用可能", "사용 가능", "พร้อมใช้", "Khả dụng", "OK", "OK", "OK"),
  closeProxySettings: proxyText("关闭代理设置", "Close proxy settings", "關閉代理設定", "プロキシ設定を閉じる", "프록시 설정 닫기", "ปิดการตั้งค่าพร็อกซี", "Đóng cài đặt proxy", "Tutup pengaturan proksi", "Cerrar ajustes de proxy", "Fechar configurações de proxy"),
} satisfies Record<ProxyWindowCopyKey, DesktopUiLocalizedText>;

function resolveProxyWindowCopy(locale: ProxySettingsLocale): ProxyWindowCopy {
  return Object.fromEntries(
    Object.entries(PROXY_WINDOW_TEXT).map(([key, values]) => [
      key,
      resolveDesktopUiLocalizedText(locale, values),
    ]),
  ) as ProxyWindowCopy;
}

function resolveLocale(value: string | null): ProxySettingsLocale {
  return normalizeDesktopUiLocale(value) ?? 'zh-CN';
}

function readLocalStorageWithLegacyFallback(
  primaryKey: string,
  legacyKey?: string,
) {
  const primaryValue = window.localStorage.getItem(primaryKey);
  if (primaryValue != null) {
    return primaryValue;
  }
  return legacyKey ? window.localStorage.getItem(legacyKey) : null;
}

function writeLocalStorageWithLegacyMirror(
  primaryKey: string,
  value: string,
  legacyKey?: string,
) {
  window.localStorage.setItem(primaryKey, value);
  if (legacyKey) {
    window.localStorage.setItem(legacyKey, value);
  }
}

function loadProxyConfig(): LoginProxyConfig {
  try {
    const raw = readLocalStorageWithLegacyFallback(
      LOGIN_PROXY_STORAGE_KEY,
      LEGACY_LOGIN_PROXY_STORAGE_KEY,
    );
    if (!raw) {
      return DEFAULT_PROXY_CONFIG;
    }
    const parsed = JSON.parse(raw) as Partial<LoginProxyConfig>;
    return {
      enabled: parsed.enabled ?? false,
      protocol:
        parsed.protocol === "https" ||
        parsed.protocol === "socks5" ||
        parsed.protocol === "http"
          ? parsed.protocol
          : "http",
      host: parsed.host ?? "",
      port: parsed.port ?? "",
      username: parsed.username ?? "",
      password: parsed.password ?? "",
    };
  } catch {
    return DEFAULT_PROXY_CONFIG;
  }
}

function hasLoginProxyConfigContent(config: LoginProxyConfig) {
  return Boolean(
    config.enabled ||
    config.host.trim() ||
    config.port.trim() ||
    config.username.trim() ||
    config.password,
  );
}

function normalizeLoginProxyDraft(config: LoginProxyConfig): LoginProxyConfig {
  return {
    enabled: Boolean(config.enabled),
    protocol:
      config.protocol === "https" || config.protocol === "socks5"
        ? config.protocol
        : "http",
    host: config.host.trim(),
    port: config.port.trim(),
    username: config.username.trim(),
    password: config.password,
  };
}

function mapSocialProxyToDraft(
  proxy: DesktopSocialProxyConfigV1,
): SocialProxyDraft {
  return {
    id: proxy.id,
    name: proxy.name,
    protocol: proxy.protocol,
    host: proxy.host,
    port: String(proxy.port),
    username: proxy.username ?? "",
    password: "",
    preservePassword: proxy.hasPassword,
    enabled: proxy.enabled,
    remark: proxy.remark ?? "",
  };
}

function formatProxyStatus(
  proxy: DesktopSocialProxyConfigV1,
  copy: ProxyWindowCopy,
) {
  if (proxy.lastCheckStatus === "ok") {
    return proxy.lastEgressIp
      ? `${copy.ok} · ${proxy.lastEgressIp}${proxy.lastGeoText ? ` · ${proxy.lastGeoText}` : ""}`
      : copy.ok;
  }
  if (proxy.lastCheckStatus === "failed") {
    return proxy.lastGeoText || copy.failed;
  }
  if (proxy.lastCheckStatus === "checking") {
    return copy.checking;
  }
  return copy.unchecked;
}

function formatBusinessDnsStatus(
  status: DesktopBusinessDnsPreferenceV1["results"][number]["status"],
  copy: ProxyWindowCopy,
) {
  if (status === "recommended") {
    return copy.recommended;
  }
  if (status === "slow") {
    return copy.slow;
  }
  if (status === "timeout") {
    return copy.timeout;
  }
  if (status === "unavailable") {
    return copy.unavailable;
  }
  return copy.normal;
}

function formatBusinessDnsCheckedAt(value: string | null | undefined, copy: ProxyWindowCopy) {
  if (!value) {
    return copy.notDetected;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return copy.notDetected;
  }
  return date.toLocaleString();
}

function resolveBusinessDnsModeDescription(mode: DesktopBusinessDnsModeV1, copy: ProxyWindowCopy) {
  if (mode === "enabled") {
    return copy.businessDnsEnabledDescription;
  }
  if (mode === "off") {
    return copy.businessDnsOffDescription;
  }
  return copy.businessDnsAutoDescription;
}

export function ProxyManagementPanel({
  bridge,
  embedded = false,
  locale,
  onClose,
  openAddProxySignal = 0,
  openDefaultStrategySignal = 0,
  showLoginProxy = true,
  showBusinessDns = false,
  showSocialProxies = true,
  onLocalPersistenceChange,
}: {
  bridge?: ProxySettingsBridgeApi;
  embedded?: boolean;
  locale: ProxySettingsLocale;
  theme?: DesktopWindowTheme;
  onClose?: () => void;
  openAddProxySignal?: number;
  openDefaultStrategySignal?: number;
  showLoginProxy?: boolean;
  showBusinessDns?: boolean;
  showSocialProxies?: boolean;
  onLocalPersistenceChange?: (snapshot: DesktopLocalPersistenceSnapshotV1) => void;
}) {
  const copy = resolveProxyWindowCopy(locale);
  const [draft, setDraft] = useState<LoginProxyConfig>(() => loadProxyConfig());
  const [localPersistence, setLocalPersistence] =
    useState<DesktopLocalPersistenceSnapshotV1 | null>(null);
  const [socialDraft, setSocialDraft] = useState<SocialProxyDraft>(
    DEFAULT_SOCIAL_PROXY_DRAFT,
  );
  const [isSocialEditorOpen, setIsSocialEditorOpen] = useState(false);
  const [isDefaultStrategyEditorOpen, setIsDefaultStrategyEditorOpen] =
    useState(false);
  const [defaultStrategyDraft, setDefaultStrategyDraft] = useState<
    "direct" | "auto"
  >("direct");
  const [loginProxyError, setLoginProxyError] = useState<string | null>(null);
  const [socialError, setSocialError] = useState<string | null>(null);
  const [savingLoginProxy, setSavingLoginProxy] = useState(false);
  const [savingSocial, setSavingSocial] = useState(false);
  const [savingDefaultStrategy, setSavingDefaultStrategy] = useState(false);
  const [testingProxyId, setTestingProxyId] = useState<string | null>(null);
  const [refreshingBusinessDns, setRefreshingBusinessDns] = useState(false);
  const socialProxies = localPersistence?.socialProxies ?? [];
  const defaultProxyAssignmentMode =
    localPersistence?.workspacePreference?.defaultProxyAssignmentMode ??
    "direct";
  const businessDns =
    localPersistence?.workspacePreference?.businessDns ??
    DEFAULT_BUSINESS_DNS_PREFERENCE;
  const businessDnsSelectionHint =
    businessDns.mode === "enabled"
      ? copy.businessDnsSelectionHintEnabled
      : businessDns.mode === "off"
        ? copy.businessDnsOffDescription
      : copy.businessDnsSelectionHintAuto;
  const businessDnsModeIndex =
    businessDns.mode === "enabled" ? 1 : businessDns.mode === "off" ? 2 : 0;

  useEffect(() => {
    let active = true;
    async function load() {
      if ((!showSocialProxies && !showBusinessDns) || !bridge?.getLocalPersistenceSnapshot) {
        return;
      }
      const snapshot = await bridge.getLocalPersistenceSnapshot();
      if (active) {
        setLocalPersistence(snapshot);
        onLocalPersistenceChange?.(snapshot);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [bridge, showBusinessDns, showSocialProxies]);

  useEffect(() => {
    const readLoginProxyConfig =
      typeof bridge?.getLoginProxyConfig === "function"
        ? () => bridge.getLoginProxyConfig!()
        : null;
    const saveLoginProxyConfig =
      typeof bridge?.setLoginProxyConfig === "function"
        ? (config: LoginProxyConfig) => bridge.setLoginProxyConfig!(config)
        : null;
    if (!showLoginProxy || !readLoginProxyConfig) {
      return;
    }
    let active = true;
    async function loadLoginProxyConfig(
      readConfig: () => Promise<LoginProxyConfig>,
      saveConfig: ((config: LoginProxyConfig) => Promise<LoginProxyConfig>) | null,
    ) {
      const localConfig = loadProxyConfig();
      try {
        const remoteConfig = await readConfig();
        if (!active || !remoteConfig) {
          return;
        }
        if (
          !hasLoginProxyConfigContent(remoteConfig) &&
          hasLoginProxyConfigContent(localConfig) &&
          saveConfig
        ) {
          const migrated = await saveConfig(normalizeLoginProxyDraft(localConfig));
          if (!active) {
            return;
          }
          setDraft(migrated);
          writeLocalStorageWithLegacyMirror(
            LOGIN_PROXY_STORAGE_KEY,
            JSON.stringify(migrated),
            LEGACY_LOGIN_PROXY_STORAGE_KEY,
          );
          return;
        }
        setDraft(remoteConfig);
        writeLocalStorageWithLegacyMirror(
          LOGIN_PROXY_STORAGE_KEY,
          JSON.stringify(remoteConfig),
          LEGACY_LOGIN_PROXY_STORAGE_KEY,
        );
      } catch {
        if (active) {
          setDraft(localConfig);
        }
      }
    }
    void loadLoginProxyConfig(readLoginProxyConfig, saveLoginProxyConfig);
    return () => {
      active = false;
    };
  }, [bridge, showLoginProxy]);

  useEffect(() => {
    if (openAddProxySignal > 0) {
      openNewSocialProxyEditor();
    }
  }, [openAddProxySignal]);

  useEffect(() => {
    if (openDefaultStrategySignal > 0) {
      openDefaultStrategyEditor();
    }
  }, [openDefaultStrategySignal]);

  async function handleSaveLoginProxy() {
    const nextDraft = normalizeLoginProxyDraft(draft);
    if (nextDraft.enabled && (!nextDraft.host || !nextDraft.port)) {
      setLoginProxyError(copy.invalidProxy);
      return;
    }
    setSavingLoginProxy(true);
    setLoginProxyError(null);
    try {
      const saved = bridge?.setLoginProxyConfig
        ? await bridge.setLoginProxyConfig(nextDraft)
        : nextDraft;
      writeLocalStorageWithLegacyMirror(
        LOGIN_PROXY_STORAGE_KEY,
        JSON.stringify(saved),
        LEGACY_LOGIN_PROXY_STORAGE_KEY,
      );
      setDraft(saved);
      onClose?.();
    } catch (error) {
      setLoginProxyError(error instanceof Error ? error.message : copy.saveFailed);
    } finally {
      setSavingLoginProxy(false);
    }
  }

  function openNewSocialProxyEditor() {
    setSocialDraft(DEFAULT_SOCIAL_PROXY_DRAFT);
    setSocialError(null);
    setIsSocialEditorOpen(true);
  }

  function openDefaultStrategyEditor() {
    setDefaultStrategyDraft(defaultProxyAssignmentMode);
    setSocialError(null);
    setIsDefaultStrategyEditorOpen(true);
  }

  function openEditSocialProxyEditor(proxy: DesktopSocialProxyConfigV1) {
    setSocialDraft(mapSocialProxyToDraft(proxy));
    setSocialError(null);
    setIsSocialEditorOpen(true);
  }

  function closeSocialProxyEditor() {
    if (savingSocial) {
      return;
    }
    setSocialDraft(DEFAULT_SOCIAL_PROXY_DRAFT);
    setSocialError(null);
    setIsSocialEditorOpen(false);
  }

  async function handleSaveSocialProxy() {
    if (!bridge?.upsertSocialProxyConfig) {
      return;
    }
    const port = Number.parseInt(socialDraft.port, 10);
    if (
      !socialDraft.host.trim() ||
      !Number.isInteger(port) ||
      port <= 0 ||
      port > 65535
    ) {
      setSocialError(copy.invalidProxy);
      return;
    }
    setSavingSocial(true);
    setSocialError(null);
    try {
      const snapshot = await bridge.upsertSocialProxyConfig({
        id: socialDraft.id,
        name:
          socialDraft.name.trim() ||
          `${socialDraft.protocol.toUpperCase()} ${socialDraft.host.trim()}:${port}`,
        protocol: socialDraft.protocol,
        host: socialDraft.host.trim(),
        port,
        username: socialDraft.username.trim() || null,
        password: socialDraft.password || null,
        preservePassword: socialDraft.preservePassword && !socialDraft.password,
        enabled: socialDraft.enabled,
        remark: socialDraft.remark.trim() || null,
      });
      setLocalPersistence(snapshot);
      onLocalPersistenceChange?.(snapshot);
      setSocialDraft(DEFAULT_SOCIAL_PROXY_DRAFT);
      setIsSocialEditorOpen(false);
    } catch (error) {
      setSocialError(
        error instanceof Error
          ? error.message
          : copy.saveFailed,
      );
    } finally {
      setSavingSocial(false);
    }
  }

  async function handleSetDefaultProxyMode(mode: "direct" | "auto") {
    if (!bridge?.setDefaultProxyAssignmentMode) {
      return;
    }
    setSavingDefaultStrategy(true);
    try {
      const snapshot = await bridge.setDefaultProxyAssignmentMode(mode);
      setLocalPersistence(snapshot);
      onLocalPersistenceChange?.(snapshot);
      setIsDefaultStrategyEditorOpen(false);
    } finally {
      setSavingDefaultStrategy(false);
    }
  }

  async function handleSetBusinessDnsMode(mode: DesktopBusinessDnsModeV1) {
    if (!bridge?.setBusinessDnsMode) {
      return;
    }
    const snapshot = await bridge.setBusinessDnsMode(mode);
    setLocalPersistence(snapshot);
    onLocalPersistenceChange?.(snapshot);
  }

  async function handleSelectBusinessDnsProvider(providerId: DesktopBusinessDnsProviderIdV1) {
    if (!bridge?.setBusinessDnsProvider || businessDns.mode !== "enabled") {
      return;
    }
    const snapshot = await bridge.setBusinessDnsProvider(providerId);
    setLocalPersistence(snapshot);
    onLocalPersistenceChange?.(snapshot);
  }

  async function handleRefreshBusinessDnsProbe() {
    if (!bridge?.refreshBusinessDnsProbe || businessDns.mode === "off") {
      return;
    }
    setRefreshingBusinessDns(true);
    setSocialError(null);
    try {
      const snapshot = await bridge.refreshBusinessDnsProbe();
      setLocalPersistence(snapshot);
      onLocalPersistenceChange?.(snapshot);
    } catch (error) {
      setSocialError(error instanceof Error ? error.message : copy.businessDnsRefreshFailed);
    } finally {
      setRefreshingBusinessDns(false);
    }
  }

  async function handleDeleteSocialProxy(id: string) {
    if (!bridge?.deleteSocialProxyConfig) {
      return;
    }
    try {
      const snapshot = await bridge.deleteSocialProxyConfig({ id });
      setLocalPersistence(snapshot);
      onLocalPersistenceChange?.(snapshot);
      setSocialDraft((current) =>
        current.id === id ? DEFAULT_SOCIAL_PROXY_DRAFT : current,
      );
      if (socialDraft.id === id) {
        setIsSocialEditorOpen(false);
      }
    } catch (error) {
      setSocialError(
        error instanceof Error
          ? error.message
          : copy.deleteFailed,
      );
    }
  }

  async function handleToggleSocialProxy(proxy: DesktopSocialProxyConfigV1) {
    if (!bridge?.setSocialProxyEnabled) {
      return;
    }
    const snapshot = await bridge.setSocialProxyEnabled({
      id: proxy.id,
      enabled: !proxy.enabled,
    });
    setLocalPersistence(snapshot);
    onLocalPersistenceChange?.(snapshot);
  }

  async function handleTestSocialProxy(id: string) {
    if (!bridge?.testSocialProxyConfig) {
      return;
    }
    setTestingProxyId(id);
    setSocialError(null);
    try {
      const snapshot = await bridge.testSocialProxyConfig({ id });
      setLocalPersistence(snapshot);
      onLocalPersistenceChange?.(snapshot);
    } catch (error) {
      setSocialError(
        error instanceof Error
          ? error.message
          : copy.testFailed,
      );
    } finally {
      setTestingProxyId(null);
    }
  }

  const socialEditorTitle = socialDraft.id ? copy.updateProxy : copy.addProxy;

  return (
    <div
      className="login-proxy-modal-body"
      data-embedded={embedded ? "true" : "false"}
    >
      {!embedded && showLoginProxy ? (
        <>
          <section className="login-proxy-modal__summary login-proxy-modal__summary--login-proxy">
            <div className="login-proxy-modal__eyebrow">
              <span>{copy.network}</span>
              <span className="login-proxy-modal__pill">
                {draft.enabled ? copy.enabledStatus : copy.disabledStatus}
              </span>
            </div>
            <span className="login-proxy-modal__section-label">
              {copy.toggle}
            </span>
            <label className="login-proxy-modal__switch">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    enabled: event.target.checked,
                  }))
                }
              />
              <span>{copy.enabled}</span>
            </label>
          </section>

          <article className="login-proxy-modal__body-panel login-proxy-modal__body-panel--login-proxy">
            <span className="login-proxy-modal__section-label">
              {copy.connection}
            </span>
            <div className="login-proxy-modal__grid">
              <label className="login-proxy-modal__field">
                <span>{copy.protocol}</span>
                <select
                  className="login-proxy-modal__select"
                  value={draft.protocol}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      protocol: event.target
                        .value as LoginProxyConfig["protocol"],
                    }))
                  }
                >
                  <option value="http">HTTP</option>
                  <option value="https">HTTPS</option>
                  <option value="socks5">SOCKS5</option>
                </select>
              </label>
              <label className="login-proxy-modal__field">
                <span>{copy.port}</span>
                <input
                  className="login-proxy-modal__input"
                  value={draft.port}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      port: event.target.value,
                    }))
                  }
                  placeholder="7890"
                />
              </label>
            </div>
            <label className="login-proxy-modal__field login-proxy-modal__field--wide">
              <span>{copy.host}</span>
              <input
                className="login-proxy-modal__input"
                value={draft.host}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    host: event.target.value,
                  }))
                }
                placeholder={copy.hostPlaceholder}
              />
            </label>
            <div className="login-proxy-modal__grid">
              <label className="login-proxy-modal__field">
                <span>{copy.username}</span>
                <input
                  className="login-proxy-modal__input"
                  value={draft.username}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      username: event.target.value,
                    }))
                  }
                  placeholder={copy.optional}
                />
              </label>
              <label className="login-proxy-modal__field">
                <span>{copy.password}</span>
                <input
                  className="login-proxy-modal__input"
                  type="password"
                  value={draft.password}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                  placeholder={copy.optional}
                />
              </label>
            </div>
            {loginProxyError ? (
              <p className="login-proxy-modal__error">{loginProxyError}</p>
            ) : null}
          </article>
        </>
      ) : null}

      {showBusinessDns ? (
      <article className="login-proxy-modal__body-panel login-proxy-modal__body-panel--business-dns">
        <div className="login-proxy-modal__grid login-proxy-modal__grid--business-dns">
          <fieldset className="login-proxy-modal__business-dns-mode">
            <legend>{copy.businessDnsMode}</legend>
            <div
              className="login-proxy-modal__business-dns-mode-options"
              style={{
                "--business-dns-mode-index": businessDnsModeIndex,
              } as CSSProperties}
            >
              {([
                ["auto", copy.businessDnsAuto],
                ["enabled", copy.businessDnsEnabled],
                ["off", copy.businessDnsOff],
              ] as Array<[DesktopBusinessDnsModeV1, string]>).map(([mode, label]) => (
                <label
                  className="login-proxy-modal__business-dns-mode-option"
                  data-checked={businessDns.mode === mode ? "true" : "false"}
                  key={mode}
                >
                  <input
                    type="radio"
                    name="business-dns-mode"
                    value={mode}
                    checked={businessDns.mode === mode}
                    onChange={() => void handleSetBusinessDnsMode(mode)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="login-proxy-modal__business-dns-summary">
            <strong>{resolveBusinessDnsModeDescription(businessDns.mode, copy)}</strong>
            <span>
              {copy.recentDetection}：{formatBusinessDnsCheckedAt(businessDns.lastCheckedAt, copy)}
            </span>
          </div>
        </div>

          <div className="login-proxy-modal__business-dns-list">
            <div className="login-proxy-modal__business-dns-list-head">
              <div>
                <span>{copy.businessDnsDetection}</span>
                <small>{businessDnsSelectionHint}</small>
              </div>
              <button
                className="login-proxy-modal__action login-proxy-modal__action--compact"
                type="button"
                disabled={refreshingBusinessDns || businessDns.mode === "off"}
                onClick={() => void handleRefreshBusinessDnsProbe()}
              >
                <IconRefresh size={14} stroke={1.9} />
                {refreshingBusinessDns ? copy.detecting : copy.refreshDetection}
              </button>
            </div>
            {businessDns.results.length ? (
              businessDns.results.map((result) => {
                const selectable = businessDns.mode === "enabled" && result.selectable && result.providerId !== "system";
                return (
                  <button
                    className="login-proxy-modal__business-dns-row"
                    type="button"
                    key={result.providerId}
                    data-selected={result.selected ? "true" : "false"}
                    data-selectable={selectable ? "true" : "false"}
                    disabled={!selectable}
                    onClick={() => void handleSelectBusinessDnsProvider(result.providerId)}
                  >
                    <span className="login-proxy-modal__business-dns-radio" aria-hidden="true" />
                    <strong>{result.providerName}</strong>
                    <span>
                      {typeof result.latencyMs === "number" ? `${result.latencyMs} ms` : copy.timeout}
                    </span>
                    <em data-status={result.status}>{formatBusinessDnsStatus(result.status, copy)}</em>
                  </button>
                );
              })
            ) : (
              <div className="login-proxy-modal__business-dns-empty">
                {copy.notDetected}
              </div>
            )}
            {socialError ? (
              <p className="login-proxy-modal__error">{socialError}</p>
            ) : null}
          </div>
      </article>
      ) : null}

      {showSocialProxies ? (
      <article className="login-proxy-modal__body-panel login-proxy-modal__body-panel--social-proxies">
        {!embedded ? (
          <div className="login-proxy-modal__subhead login-proxy-modal__subhead--list">
            <div className="login-proxy-modal__toolbar-actions">
              <button
                className="login-proxy-modal__action login-proxy-modal__action--compact"
                type="button"
                onClick={openNewSocialProxyEditor}
              >
                {copy.addProxy}
              </button>
              <button
                className="login-proxy-modal__icon-action"
                type="button"
                aria-label={copy.defaultStrategy}
                title={copy.defaultStrategy}
                onClick={openDefaultStrategyEditor}
              >
                <IconSettings size={16} stroke={1.9} />
              </button>
            </div>
          </div>
        ) : null}
        <div
          className="login-proxy-modal__proxy-list"
          data-empty={socialProxies.length ? "false" : "true"}
        >
          <table className="login-proxy-modal__proxy-table">
            <colgroup>
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--name" />
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--endpoint" />
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--status" />
              <col className="login-proxy-modal__proxy-col login-proxy-modal__proxy-col--actions" />
            </colgroup>
            <thead>
              <tr>
                <th>{copy.listName}</th>
                <th>{copy.listEndpoint}</th>
                <th>{copy.listStatus}</th>
                <th>{copy.listActions}</th>
              </tr>
            </thead>
            <tbody>
              {socialProxies.length ? (
                socialProxies.map((proxy) => (
                  <tr className="login-proxy-modal__proxy-row" key={proxy.id}>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--name">
                      <strong>{proxy.name}</strong>
                      {proxy.remark ? <p>{proxy.remark}</p> : null}
                    </td>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--endpoint">
                      <strong>{proxy.protocol.toUpperCase()}</strong>
                      <p>
                        {proxy.host}:{proxy.port}
                      </p>
                    </td>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--status">
                      <span
                        className="login-proxy-modal__proxy-status"
                        data-enabled={proxy.enabled ? "true" : "false"}
                      >
                        {formatProxyStatus(proxy, copy)}
                      </span>
                    </td>
                    <td className="login-proxy-modal__proxy-cell login-proxy-modal__proxy-cell--actions">
                      <div className="login-proxy-modal__actions">
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          onClick={() => openEditSocialProxyEditor(proxy)}
                        >
                          {copy.edit}
                        </button>
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          onClick={() => void handleToggleSocialProxy(proxy)}
                        >
                          {proxy.enabled ? copy.disable : copy.enable}
                        </button>
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          disabled={testingProxyId === proxy.id}
                          onClick={() => void handleTestSocialProxy(proxy.id)}
                        >
                          {testingProxyId === proxy.id
                            ? copy.checkStatus
                            : copy.test}
                        </button>
                        <button
                          className="login-proxy-modal__dismiss"
                          type="button"
                          onClick={() => void handleDeleteSocialProxy(proxy.id)}
                        >
                          {copy.delete}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="login-proxy-modal__proxy-row login-proxy-modal__proxy-row--empty">
                  <td colSpan={4}>
                    <div className="login-proxy-modal__empty">
                      <strong>{copy.noProxy}</strong>
                      {copy.noProxyHint ? <p>{copy.noProxyHint}</p> : null}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </article>
      ) : null}

      {showSocialProxies && isSocialEditorOpen ? (
        <div className="login-proxy-modal__editor-backdrop" role="presentation">
          <section
            className="login-proxy-modal__editor"
            role="dialog"
            aria-modal="true"
            aria-label={socialEditorTitle}
          >
            <header className="login-proxy-modal__editor-header">
            <div>
              <strong>{socialEditorTitle}</strong>
            </div>
              <button
                className="login-proxy-modal__editor-close"
                type="button"
                aria-label={copy.cancel}
                onClick={closeSocialProxyEditor}
              >
                <IconX size={16} stroke={1.9} />
              </button>
            </header>
            <div className="login-proxy-modal__editor-body">
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.proxyName}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.name}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder={copy.proxyNamePlaceholder}
                  />
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.protocol}</span>
                  <select
                    className="login-proxy-modal__select"
                    value={socialDraft.protocol}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        protocol: event.target
                          .value as DesktopSocialProxyProtocolV1,
                      }))
                    }
                  >
                    <option value="http">HTTP</option>
                    <option value="https">HTTPS</option>
                    <option value="socks5">SOCKS5</option>
                  </select>
                </label>
              </div>
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.host}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.host}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        host: event.target.value,
                      }))
                    }
                    placeholder={copy.hostPlaceholder}
                  />
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.port}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.port}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        port: event.target.value,
                      }))
                    }
                    placeholder="7890"
                  />
                </label>
              </div>
              <div className="login-proxy-modal__grid">
                <label className="login-proxy-modal__field">
                  <span>{copy.username}</span>
                  <input
                    className="login-proxy-modal__input"
                    value={socialDraft.username}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        username: event.target.value,
                      }))
                    }
                    placeholder={copy.optional}
                  />
                </label>
                <label className="login-proxy-modal__field">
                  <span>{copy.password}</span>
                  <input
                    className="login-proxy-modal__input"
                    type="password"
                    value={socialDraft.password}
                    onChange={(event) =>
                      setSocialDraft((current) => ({
                        ...current,
                        password: event.target.value,
                        preservePassword: current.id
                          ? !event.target.value
                          : false,
                      }))
                    }
                    placeholder={
                      socialDraft.preservePassword ? "********" : copy.optional
                    }
                  />
                </label>
              </div>
              <label className="login-proxy-modal__field login-proxy-modal__field--wide">
                <span>{copy.remark}</span>
                <input
                  className="login-proxy-modal__input"
                  value={socialDraft.remark}
                  onChange={(event) =>
                    setSocialDraft((current) => ({
                      ...current,
                      remark: event.target.value,
                    }))
                  }
                  placeholder={copy.optional}
                />
              </label>
              {socialError ? (
                <p className="login-proxy-modal__error">{socialError}</p>
              ) : null}
            </div>
            <footer className="login-proxy-modal__editor-footer">
              <button
                className="login-proxy-modal__dismiss"
                type="button"
                onClick={closeSocialProxyEditor}
              >
                {copy.cancel}
              </button>
              <button
                className="login-proxy-modal__action"
                type="button"
                disabled={savingSocial}
                onClick={() => void handleSaveSocialProxy()}
              >
                {socialEditorTitle}
              </button>
            </footer>
          </section>
        </div>
      ) : null}

      {showSocialProxies && isDefaultStrategyEditorOpen ? (
        <div className="login-proxy-modal__editor-backdrop" role="presentation">
          <section
            className="login-proxy-modal__editor login-proxy-modal__editor--compact"
            role="dialog"
            aria-modal="true"
            aria-label={copy.defaultStrategy}
          >
            <header className="login-proxy-modal__editor-header">
              <div>
                <strong>{copy.defaultStrategy}</strong>
              </div>
              <button
                className="login-proxy-modal__editor-close"
                type="button"
                aria-label={copy.cancel}
                disabled={savingDefaultStrategy}
                onClick={() => setIsDefaultStrategyEditorOpen(false)}
              >
                <IconX size={16} stroke={1.9} />
              </button>
            </header>
            <div className="login-proxy-modal__editor-body">
              <label className="login-proxy-modal__field login-proxy-modal__field--wide">
                <span>{copy.defaultStrategy}</span>
                <select
                  className="login-proxy-modal__select"
                  value={defaultStrategyDraft}
                  onChange={(event) =>
                    setDefaultStrategyDraft(
                      event.target.value === "auto" ? "auto" : "direct",
                    )
                  }
                >
                  <option value="direct">{copy.directDefault}</option>
                  <option value="auto">{copy.autoDefault}</option>
                </select>
              </label>
            </div>
            <footer className="login-proxy-modal__editor-footer">
              <button
                className="login-proxy-modal__dismiss"
                type="button"
                disabled={savingDefaultStrategy}
                onClick={() => setIsDefaultStrategyEditorOpen(false)}
              >
                {copy.cancel}
              </button>
              <button
                className="login-proxy-modal__action"
                type="button"
                disabled={savingDefaultStrategy}
                onClick={() => void handleSetDefaultProxyMode(defaultStrategyDraft)}
              >
                {copy.save}
              </button>
            </footer>
          </section>
        </div>
      ) : null}

      {!embedded && showLoginProxy ? (
        <footer className="login-proxy-modal__footer">
          <button
            className="login-proxy-modal__dismiss"
            type="button"
            disabled={savingLoginProxy}
            onClick={onClose}
          >
            {copy.cancel}
          </button>
          <button
            className="login-proxy-modal__action"
            type="button"
            disabled={savingLoginProxy}
            onClick={() => void handleSaveLoginProxy()}
          >
            {copy.save}
          </button>
        </footer>
      ) : null}
    </div>
  );
}

export function ProxySettingsWindowApp() {
  const bridge = (window as Window & { kt4Desktop?: ProxySettingsBridgeApi })
    .kt4Desktop;
  const params = new URLSearchParams(window.location.search);
  const locale = resolveLocale(params.get("locale"));
  const theme = resolveWindowThemeFromLocation();
  const panel = resolveProxySettingsWindowPanel(params.get("panel"));
  const copy = resolveProxyWindowCopy(locale);
  const panelTitle =
    panel === "business-dns"
      ? copy.businessDnsTitle
      : panel === "login-proxy"
        ? resolveDesktopUiLocalizedText(
            locale,
            proxyText(
              "登录网络代理",
              "Login Network Proxy",
              "登入網路代理",
              "ログインネットワークプロキシ",
              "로그인 네트워크 프록시",
              "พร็อกซีเครือข่ายสำหรับเข้าสู่ระบบ",
              "Proxy mạng đăng nhập",
              "Proxy jaringan login",
              "Proxy de red de inicio de sesión",
              "Proxy de rede de login",
            ),
          )
        : copy.title;
  const panelSubtitle =
    panel === "business-dns"
      ? copy.businessDnsDescription
      : panel === "proxy"
        ? resolveDesktopUiLocalizedText(
            locale,
            proxyText(
              "配置社交平台代理和连接检测。",
              "Configure social proxies and connection checks.",
              "設定社交平台代理與連線檢測。",
              "ソーシャルプロキシと接続確認を設定します。",
              "소셜 프록시와 연결 검사를 설정합니다.",
              "ตั้งค่าพร็อกซีโซเชียลและการตรวจเชื่อมต่อ",
              "Cấu hình proxy mạng xã hội và kiểm tra kết nối.",
              "Konfigurasi proksi sosial dan cek koneksi.",
              "Configura proxies sociales y comprobación de conexión.",
              "Configure proxies sociais e verificação de conexão.",
            ),
          )
        : resolveDesktopUiLocalizedText(
            locale,
            proxyText(
              "仅用于连接登录服务，不影响登录后的社交端口代理配置。",
              "Used only for login service connectivity. Social port proxies after login are not affected.",
              "僅用於連接登入服務，不影響登入後的社交端口代理設定。",
              "ログインサービス接続のみに使用します。ログイン後のソーシャルポートプロキシには影響しません。",
              "로그인 서비스 연결에만 사용되며 로그인 후 소셜 포트 프록시에는 영향을 주지 않습니다.",
              "ใช้เฉพาะเชื่อมต่อบริการเข้าสู่ระบบ ไม่กระทบพร็อกซีพอร์ตโซเชียลหลังเข้าสู่ระบบ",
              "Chỉ dùng để kết nối dịch vụ đăng nhập, không ảnh hưởng proxy cổng mạng xã hội sau đăng nhập.",
              "Hanya untuk koneksi layanan login, tidak memengaruhi proksi port sosial setelah login.",
              "Solo se usa para conectar el servicio de inicio de sesión; no afecta los proxies sociales después de iniciar sesión.",
              "Usado apenas para conectar o serviço de login; não afeta proxies sociais após o login.",
            ),
          );

  useEffect(() => {
    document.title = panelTitle;
  }, [panelTitle]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        window.close();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ThemedWindowShell
      className="login-proxy-window-shell"
      kind="login-proxy"
      theme={theme}
    >
      <section
        className="login-proxy-window"
        role="dialog"
        aria-modal={panel === "login-proxy"}
        aria-label={panelTitle}
      >
        <header className="login-proxy-window__header window-drag-region">
          <div className="login-proxy-window__heading">
            <h1>{panelTitle}</h1>
            <p>{panelSubtitle}</p>
          </div>
          <button
            type="button"
            className="login-proxy-window__close window-no-drag"
            aria-label={copy.closeProxySettings}
            onClick={() => window.close()}
          >
            <IconX size={18} stroke={1.8} />
          </button>
        </header>

        <main className="login-proxy-window__body kt4-themed-scrollbar window-no-drag">
          <ProxyManagementPanel
            bridge={bridge}
            locale={locale}
            theme={theme}
            onClose={() => window.close()}
            showLoginProxy={panel === "login-proxy"}
            showBusinessDns={panel === "business-dns"}
            showSocialProxies={panel === "proxy"}
          />
        </main>
      </section>
    </ThemedWindowShell>
  );
}
