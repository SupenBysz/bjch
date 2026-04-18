export type AnnouncementLocale = 'zh-CN' | 'en-US';

export const ANNOUNCEMENTS: Record<AnnouncementLocale, string[]> = {
  'zh-CN': ['平台接入统一从 bus4.ktcp.cc 进入', '登录后的中间区域保留原生社交平台 Web 布局'],
  'en-US': ['Platform access now enters through bus4.ktcp.cc', 'The center workspace preserves native social web layouts']
};
