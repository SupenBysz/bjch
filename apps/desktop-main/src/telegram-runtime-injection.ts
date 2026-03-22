import type { PlatformRuntimeInjectionSnapshotV1 } from '@kt3/contracts';

export function createTelegramRuntimeInjectionSnapshot(): PlatformRuntimeInjectionSnapshotV1 {
  return {
    platform: 'telegram',
    status: 'wired',
    source: 'legacy-extraction',
    stages: [
      {
        stageId: 'auth_detect',
        status: 'wired',
        selectorHints: ['canvas.qr-canvas', '.page-signQR'],
        hostSeams: ['plugin-host.lifecycle', 'runtime summary'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:initLoginQrSync', 'TelegramKT-Alpha/script.js:logined'],
        notes: ['先沿用旧脚本里的二维码和登录态识别线索，不搬备注/UI增强逻辑。']
      },
      {
        stageId: 'session_detect',
        status: 'wired',
        selectorHints: ['ul.chatlist', 'div[data-mid]', 'appImManager.chat.peerId'],
        hostSeams: ['conversation pipeline conversationId mapping'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:getCurrAccount', 'TelegramKT-Alpha/script.js:watchChatList'],
        notes: ['当前只要求当前活动会话和最小会话标识，不扩联系人/群组高级对象。']
      },
      {
        stageId: 'input_runtime',
        status: 'wired',
        selectorHints: ['appImManager.chat.input.messageInput'],
        hostSeams: ['requestTranslation', 'requestSendGate'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:watchInit', 'TelegramKT-Alpha/script.js:onInputDomChange'],
        notes: ['先定位输入框和输入变化，不搬旧 preview/UI 工具区。']
      },
      {
        stageId: 'send_gate',
        status: 'wired',
        selectorHints: ['appImManager.chat.input.sendMessage'],
        hostSeams: ['message.outgoing.draft', 'send gate'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:logined sendMessage hook'],
        notes: ['发送前统一转成 outgoing draft，经宿主 policy 决定放行或阻断。']
      },
      {
        stageId: 'message_observer',
        status: 'wired',
        selectorHints: ['div[data-mid]', 'div.message.spoilers-container'],
        hostSeams: ['message.incoming', 'message.outgoing.sent'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:getMsgs', 'TelegramKT-Alpha/script.js:watchChat'],
        notes: ['第一阶段只观察基础文本消息，不接媒体、回复链和复杂富文本。']
      },
      {
        stageId: 'checkpoint',
        status: 'wired',
        hostSeams: ['conversation checkpoint', 'dedupe key'],
        legacyAnchors: ['TelegramKT-Alpha/script.js:getMsgs lastId'],
        notes: ['checkpoint 先按 conversationId + messageId 建最小去重游标。']
      }
    ]
  };
}
