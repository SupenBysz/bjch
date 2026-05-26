export type AnnouncementLocale = 'zh-CN' | 'en-US' | 'my';

export const ANNOUNCEMENTS: Record<AnnouncementLocale, string[]> = {
  'zh-CN': ['平台接入统一从本地配置的业务后端入口进入', '登录后的中间区域保留原生社交平台 Web 布局'],
  'en-US': ['Platform access now enters through the configured business backend endpoint', 'The center workspace preserves native social web layouts'],
  'my': ['ပလက်ဖောင်း ဝင်ရောက်မှုကို ဒေသတွင်း သတ်မှတ်ထားသော လုပ်ငန်း backend ဝင်ပေါက်မှ ဝင်ပါ', 'ဝင်ရောက်ပြီးနောက် အလယ်ပိုင်းလုပ်ငန်းခွင်သည် မူရင်း social platform Web layout ကို ထိန်းသိမ်းထားသည်']
};
