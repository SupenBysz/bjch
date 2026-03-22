import type { PlatformRuntimeInjectionSnapshotV1 } from '@kt3/contracts';

export function createWhatsAppRuntimeInjectionSnapshot(): PlatformRuntimeInjectionSnapshotV1 {
  return {
    platform: 'whatsapp',
    status: 'wired',
    source: 'legacy-extraction',
    stages: [
      {
        stageId: 'auth_detect',
        status: 'wired',
        selectorHints: ['canvas[aria-label*="Scan"]', '[data-testid="chat-list-search"]'],
        hostSeams: ['plugin-host.lifecycle', 'runtime summary'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:initLoginQrSync', 'WhatsAppKT-Alpha/script.js:logined'],
        notes: ['先沿用旧脚本里的扫码态和登录态识别线索，不搬旧顶部工具栏和业务 UI。']
      },
      {
        stageId: 'session_detect',
        status: 'wired',
        selectorHints: ['#main', '[data-testid="conversation-panel-wrapper"]', '[data-id]'],
        hostSeams: ['conversation pipeline conversationId mapping'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:getCurrSession', 'WhatsAppKT-Alpha/script.js:watchCurrSession'],
        notes: ['当前只要求当前活动会话和最小账号/会话标识，不扩联系人、群组和业务号高级对象。']
      },
      {
        stageId: 'input_runtime',
        status: 'wired',
        selectorHints: ['footer [contenteditable="true"]', 'div.lexical-rich-text-input'],
        hostSeams: ['requestTranslation', 'requestSendGate'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:onOpenRight', 'WhatsAppKT-Alpha/script.js:listenInputEvents'],
        notes: ['先定位 contenteditable/lexical 输入区和输入变化，不搬旧翻译预览和快捷工具条。']
      },
      {
        stageId: 'send_gate',
        status: 'wired',
        selectorHints: ['footer button[data-tab]', 'footer span[data-icon="send"]'],
        hostSeams: ['message.outgoing.draft', 'send gate'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:isSendButton', 'WhatsAppKT-Alpha/script.js:onOpenRight send intercept'],
        notes: ['点击发送或回车前统一转成 outgoing draft，经宿主策略决定放行或阻断。']
      },
      {
        stageId: 'message_observer',
        status: 'wired',
        selectorHints: ['#main [role="application"]', '#main div[data-id]'],
        hostSeams: ['message.incoming', 'message.outgoing.sent'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:watchMsg.observe', 'WhatsAppKT-Alpha/script.js:getMsgs'],
        notes: ['第一阶段只观察基础文本消息，不接媒体、引用链、reaction 和业务号扩展字段。']
      },
      {
        stageId: 'checkpoint',
        status: 'wired',
        hostSeams: ['conversation checkpoint', 'dedupe key'],
        legacyAnchors: ['WhatsAppKT-Alpha/script.js:getMsgs lastMsgId'],
        notes: ['checkpoint 先按 conversationId + messageId 建最小去重游标，不做全量历史补偿。']
      }
    ]
  };
}
