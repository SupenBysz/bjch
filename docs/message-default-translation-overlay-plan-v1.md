# Message Default Translation Overlay Plan V1

Snapshot date: `2026-04-12`

Branch: `feat/message-default-translation-overlay`

## Background

KT4 Desktop already has these foundations:

1. Telegram message observation can emit `message.incoming` and `message.outgoing.sent`.
2. Local SQLite conversation archive stores current message facts and translation facts in `desktop-main`.
3. Outgoing translation-gated send is validated:
   - translation failure blocks platform native send
   - translation success sends translated text, not the operator's original input
   - archive preserves `sourceText`, translated text, `deliveredText`, translation status, and delivery status
4. `google-local` now defaults to `translate.googleapis.com/translate_a/single` with `client=dict-chrome-ex`.

The new requirement is separate from composer preview:

> In the conversation area, every message should show its corresponding translation by default, regardless of whether the message was sent by the customer or by the operator.

2026-04-12 visual correction:

The first Telegram overlay implementation proved the archive/resolver chain but the DOM placement is not acceptable. The display layer must not be appended as an external helper row that changes Telegram's bubble geometry. It must be rendered inside the native Telegram bubble content as a second message layer.

Correct Telegram visual semantics:

1. The native Telegram `.message` remains the top layer.
2. The KT4-owned display layer is inserted directly below that native `.message`.
3. For outgoing/self messages, the native top layer is the delivered platform text and the KT4 lower layer is the operator's original/source text.
4. For incoming/peer messages, the native top layer is the customer original text and the KT4 lower layer is the operator-language translation.
5. If the native bubble has `.bubble-tail`, the tail moves after the KT4 lower layer and aligns to the bottom of that layer.
6. If the native bubble has no `.bubble-tail` because it is part of a consecutive message group, KT4 must not create one.
7. The AI retranslate button is a visual affordance inside the KT4 lower layer for this iteration; the retranslate action is not part of the current implementation scope.

## Outcome

The conversation area should display a KT4-owned translation line for visible messages:

1. Incoming customer messages keep the platform original text and show an operator-readable translation.
2. Outgoing operator messages keep the platform delivered text and show the corresponding operator-readable text.
3. Translation display is automatic for visible messages and newly observed messages.
4. Historical translations are reused from local SQLite whenever possible.
5. Missing display translations are filled asynchronously through the desktop translation orchestrator.
6. Translation display failure never blocks sending, receiving, or native platform interaction.
7. If the visible message is already in the operator display language, KT4 must not show a duplicate translation layer.
8. For the first `zh-CN` display target, mixed Chinese plus technical English terms is treated as already operator-readable and must not show a duplicate translation layer.
9. Telegram visible-message extraction must translate only `.content-inner .text-content` body content; sender names, nicknames, titles, buttons, media controls, and message chrome must not enter translation source text.

## Hard Boundaries

1. Telegram first. Do not widen to WhatsApp or LINE in this iteration.
2. Do not modify native platform message text.
3. Do not make renderer own archive truth.
4. Do not use browser plugin scripts as translation policy owners.
5. Do not do full historical backfill.
6. Do not translate every already-loaded historical DOM message on startup.
7. Do not change outgoing send behavior in this track.
8. Do not let display translations overwrite outgoing-send archive fields such as `deliveredText`.
9. Do not introduce arbitrary broad plugin IPC.
10. Do not add cloud sync, backup, export, or cross-device migration.

## Direction Semantics

### Incoming Messages

For incoming customer messages:

1. Source text is the platform-observed customer text.
2. Display translation target is the operator display language.
3. First frozen default: `zh-CN`.
4. Translation can be persisted as a reusable display translation.

### Outgoing Messages

For outgoing operator messages:

1. If archive has original operator `sourceText`, display that text as the operator-readable line.
2. If archive has no original `sourceText` but has `deliveredText`, translate `deliveredText` into the operator display language.
3. If neither exists, translate the DOM-observed message text.
4. For KT4 translation-gated sends, this means a platform bubble like `test test test` can show the original Chinese operator text below it.
5. The displayed operator-readable line must not rewrite the platform bubble and must not create another outgoing send event.

## Translation Purpose Model

Display translations must be distinguished from send-preparation translations.

Recommended first schema shape:

```text
conversation_translation.purpose
  outgoing_prepare
  message_display
  gap_fill
```

Rules:

1. New display-overlay translations use `purpose = message_display`.
2. Existing rows without purpose are treated as legacy reusable translation rows only where the current query path already allows it.
3. `message_display` rows can be reused by `platform/accountId/conversationId/messageId/sourceTextHash/targetLang/mode/purpose`.
4. `message_display` rows must not update `conversation_message.translated_text_latest`.
5. `message_display` rows must not update `delivered_text`, `delivered_lang`, `translation_status_latest`, or `delivery_status_latest`.
6. Outgoing-send `translation.completed` facts remain the audit source for what was sent.

If adding `purpose` to `conversation_translation` becomes too risky during implementation, the fallback is a dedicated table:

```text
conversation_message_display_translation
```

Do not implement both in the same iteration unless migration review requires it.

## Host Runtime Shape

Add a desktop-main-owned batch capability:

```text
messageDisplayTranslation.resolve
```

Minimum request item:

1. `platform`
2. `viewId`
3. `accountId`
4. `conversationId`
5. `messageId`
6. `clientMessageId`
7. `direction`
8. `observedText`
9. `targetLang`
10. `sourceTextHash`

Minimum result item:

1. `messageId`
2. `clientMessageId`
3. `status`: `ready | pending | skipped | failed`
4. `sourceText`
5. `displayText`
6. `targetLang`
7. `provider`
8. `translationId`
9. `reasonCode`

Host responsibilities:

1. Resolve the best source text.
2. Read reusable display translation from SQLite first.
3. Queue missing translations with dedupe.
4. Use `translationOrchestrator`.
5. Persist completed `message_display` translations.
6. Return cached and pending state to the runtime.
7. Return `skipped` when the source language already matches the target display language or the translated text is equivalent to the source text.

Runtime responsibilities:

1. Observe visible message bubbles.
2. Attach stable KT4-owned translation containers.
3. Request display translations in batches.
4. Render ready/pending/failed state.
5. Avoid duplicate DOM inserts.
6. Never own archive truth.
7. Pre-skip obvious same-language visible text and remove any stale KT4 display node for that message.

## DOM Overlay Rules

1. Inject a KT4-owned child node inside the native Telegram `.bubble-content`.
2. Use a stable marker such as `data-kt4-message-display-translation`.
3. Preserve platform layout and pointer behavior.
4. Keep text compact:
   - incoming: native top layer is customer original text; KT4 lower layer is the operator-language translation
   - outgoing: native top layer is the delivered platform text; KT4 lower layer is the operator/source text
5. Do not use the existing composer preview shell.
6. Do not treat the display overlay as a message node during message observation.
7. Overlay nodes must be excluded by the current `isKt4InjectedNode` checks.
8. Do not select a global first `.bubble-content`; always locate the bubble from the current message candidate node.
9. Do not change `.bubble-content-wrapper` or `.bubble-content` global display/width semantics just to fit the KT4 layer.
10. When a native `.bubble-tail` exists, move or render it after the KT4 lower layer and align it to the bottom of the final visible layer.
11. When a native `.bubble-tail` is absent, do not create one. Consecutive Telegram message groups only have a tail on the last message.
12. Preserve Telegram `.time`, `.time-inner`, sending status, and native message content in the native top layer.
13. Add the `AI` button only as a non-functional visual affordance inside the KT4 lower layer in this iteration.

## Iteration Plan

### P0 Requirement Freeze And SSOT

Status: current.

1. Freeze this plan.
2. Link it from the active skill.
3. Keep this branch isolated from outgoing-send behavior changes.

### P1 Archive Model

Status: completed on `2026-04-12`.

1. Add translation purpose support or a dedicated display translation table.
2. Add migration coverage.
3. Add query helpers for message display translations.
4. Prove display translations do not overwrite send-preparation or delivered-text fields.

Implementation notes:

1. `conversation_translation.purpose` was added by schema migration v3.
2. Allowed active purposes are:
   - `gap_fill`
   - `outgoing_prepare`
   - `message_display`
3. Existing/current non-display translation reuse paths exclude `message_display` rows by default.
4. `findReusableTranslation(...)` can explicitly request `translationPurpose: "message_display"` for the upcoming display resolver.
5. `message_display` `translation.completed` events are persisted into `conversation_translation` but do not update:
   - `conversation_message.translated_text_latest`
   - `conversation_message.translated_target_lang_latest`
   - `conversation_message.delivered_text`
   - `conversation_message.delivered_lang`
   - `conversation_message.translation_status_latest`
   - `conversation_message.delivery_status_latest`
6. Outgoing translation-gated send now marks its completed translation facts with `translationPurpose: "outgoing_prepare"`.

### P2 Host Display Translation Resolver

Status: completed on `2026-04-12`.

1. Add a desktop-main resolver for batch message display translations.
2. Implement source resolution:
   - outgoing archived `sourceText`
   - outgoing `deliveredText`
   - observed DOM text
3. Add in-flight dedupe by conversation/message/source hash/target/purpose.
4. Add provider-aware concurrency behavior.
5. Persist completed display translations.

Implementation notes:

1. `messageDisplayTranslation.resolve` is exposed through the runtime bridge as
   `kt4-desktop:runtime-resolve-message-display-translations`.
2. The resolver stays in `desktop-main` and reads archive current-message facts before deciding display source.
3. Incoming messages use archived source text first, then observed DOM text.
4. Outgoing messages return archived operator `sourceText` directly when present.
5. Outgoing messages without archived operator source translate archived `deliveredText`, then observed DOM text.
6. Missing display translations are deduped by `message_display/platform/account/conversation/message/sourceHash/target/mode`.
7. Missing display translations use no resolver-level concurrency cap on the default `google-local` Web API path and are persisted as `translationPurpose: "message_display"` on completion.
8. Hidden Google Translate browser-surface fallback remains a non-default correction path and keeps its own serialized execution guard.
9. Source text already matching the target language returns `skipped` and does not call the translator.
10. Provider results that are equivalent to the source text return `skipped` and are not persisted as display translations.
11. The runtime IPC waits for queued visible-message display translations to finish, so the UI receives `ready`, `skipped`, or `failed` instead of repeatedly re-queueing stale `pending` slots.
12. The Telegram runtime delays creating a visible KT4 translation block until the result is `ready` or `failed`; `skipped` results stay invisible so numbers, Chinese text, and same-text provider results do not flash `翻译中...` before disappearing.
13. Telegram runtime reads translation source text only from `.content-inner .text-content`; it strips trailing Telegram meta from that body scope and ignores nicknames outside the content body.
14. Runtime callers receive `ready`, `pending`, `skipped`, or `failed` item states.
15. The generic reusable-translation cache now includes translation purpose, and purpose-aware requests pass `translationPurpose` through to archive reuse lookup.

Validation notes:

1. `npm run build -w @kt4/contracts`
2. `npm run build -w @kt4/desktop-main`
3. `npm run build -w @kt4/desktop-preload`
4. `node --test apps/desktop-main/test/message-display-translation-resolver.test.js apps/desktop-main/test/conversation-archive-schema-runtime.test.js apps/desktop-main/test/conversation-archive-append.test.js apps/desktop-main/test/conversation-archive-translation.test.js apps/desktop-main/test/outgoing-translation-gated-send.test.js`
5. `npm test -w @kt4/desktop-main`

### P3 Telegram Runtime Overlay

Status: completed on `2026-04-12`.

1. Collect visible message candidate nodes.
2. Attach a stable display translation slot.
3. Batch request host display translations.
4. Render cached translations immediately.
5. Render pending and failed states without layout jump.
6. Ensure KT4 overlay nodes are ignored by message observation.

Implementation notes:

1. The local Telegram runtime attaches KT4-owned slots marked with `data-kt4-message-display-translation`.
2. Visible message candidates are collected from the existing conservative live-message collector and limited to near-viewport bubbles.
3. Runtime requests are batched through `window.kt4RuntimeBridge.resolveMessageDisplayTranslations(...)`.
4. Overlay slots render `ready`, `pending`, `failed`, and `skipped` states.
5. Pending responses schedule a bounded recheck instead of blocking native Telegram interaction.
6. `readLiveMessageText(...)` and `readLiveMessageHtml(...)` remove KT4 overlay nodes before message observation payloads are built.
7. Mutation observers skip KT4-injected nodes and do not re-observe overlay DOM as Telegram messages.
8. The Telegram artifact wrapper exposes the same resolver bridge to page-runtime plugins.
9. The first delivery keeps the display target fixed to `zh-CN`.

Validation notes:

1. `npm run build -w @kt4/contracts && npm run build -w @kt4/desktop-preload && npm run build -w @kt4/desktop-main`
2. `node --test apps/desktop-main/test/telegram-runtime-injection.test.js apps/desktop-main/test/message-display-translation-resolver.test.js apps/desktop-main/test/conversation-archive-append.test.js`
3. `npm test -w @kt4/desktop-main`

### P4 New Message Realtime Loop

Status: completed on `2026-04-12`.

1. When incoming messages are observed, request display translation.
2. When outgoing sent echoes are matched, request display translation.
3. Reuse `clientMessageId -> messageId` promotion for outgoing KT4 sends.
4. Do not duplicate translations when a temporary Telegram id is later replaced by a stable id.

Implementation notes:

1. Live message observation now schedules the display overlay after `message_observed` finishes crossing the runtime bridge, so archive writes can win before display source resolution.
2. Fixture observation follows the same post-observation display scheduling path.
3. Overlay scans can peek pending outgoing echo metadata without consuming it, allowing display requests to include `clientMessageId` while leaving the real echo match for message observation.
4. Pending echo scans still consume matches explicitly and continue to emit `message.outgoing.sent`.
5. Display translation in-flight dedupe now prefers `clientMessageId`, preventing duplicate work when Telegram replaces a temporary outgoing id with a stable `messageId`.
6. Runtime diagnostics expose realtime display trigger counts and last trigger identity.

Validation notes:

1. `npm run build -w @kt4/contracts && npm run build -w @kt4/desktop-preload && npm run build -w @kt4/desktop-main`
2. `node --test apps/desktop-main/test/telegram-runtime-injection.test.js apps/desktop-main/test/message-display-translation-resolver.test.js apps/desktop-main/test/conversation-archive-append.test.js`

### P4.5 Telegram Bubble-Native Display Layout

Status: completed on `2026-04-12`.

Problem:

1. The current overlay logic inserts a KT4 translation row in a visually external way.
2. Long or multi-line messages can look unfriendly because the extra row changes bubble geometry.
3. Early console prototypes also showed two failure modes that must be avoided:
   - selecting the wrong DOM object by using a global first `.bubble-content`
   - leaving the native `.bubble-tail` attached to the old top layer instead of the final bottom layer

Required behavior:

1. For every display-capable Telegram message, locate the bubble from that specific message candidate.
2. Find the nearest native `.bubble-content` and the current native `.message`.
3. Insert the KT4 display layer after the native `.message`.
4. Insert the KT4 display layer before `.bubble-tail` when that tail exists.
5. Move/preserve `.bubble-tail` after the KT4 layer only when the native bubble already has one.
6. Do not create a new `.bubble-tail` for consecutive grouped messages that do not have a tail.
7. The native Telegram message remains the top visual layer for both incoming and outgoing messages.
8. The KT4 layer remains the lower visual layer for both incoming and outgoing messages.
9. Outgoing/self semantics:
   - native top layer: delivered platform text
   - KT4 lower layer: operator/source text
10. Incoming/peer semantics:
   - native top layer: customer original text
   - KT4 lower layer: translated operator-language text
11. Add an `AI` button inside the KT4 lower layer as a visual-only affordance.
12. Keep archive/resolver/send behavior unchanged.

Implementation plan:

1. Add bubble-local DOM helpers:
   - `findTelegramBubbleContentForMessage(node)`
   - `findTelegramNativeMessageNode(node)`
   - `findTelegramBubbleTailForMessage(node)`
2. Rewrite `ensureMessageDisplayTranslationSlot(node)` to mount inside the current bubble only.
3. Split display slot rendering from slot placement so future plugin variants can reuse the placement rule.
4. Replace external helper-row CSS with bubble-native `.message.kt4-message-display` CSS.
5. Ensure `readLiveMessageText(...)` and `readLiveMessageHtml(...)` still remove the KT4 lower layer before archiving.
6. Ensure mutation observers still skip KT4-injected nodes.
7. Add tests for:
   - no global `.bubble-content` selection
   - outgoing native layer remains above KT4 source layer
   - incoming native layer remains above KT4 translated layer
   - native `.bubble-tail` is preserved and placed after KT4 when present
   - no `.bubble-tail` is created when absent
   - `.time` and sending status stay inside the native top layer
   - long text wraps inside the KT4 lower layer

Implementation notes:

1. `findTelegramBubbleContentForMessage(...)`, `findTelegramNativeMessageNode(...)`, and `findTelegramBubbleTailForMessage(...)` now locate placement targets from the current message candidate instead of using global Telegram DOM selection.
2. `ensureMessageDisplayTranslationSlot(...)` mounts the KT4-owned lower layer inside the same native `.bubble-content`.
3. Existing duplicate KT4 display slots inside the same bubble are removed before mounting the active slot.
4. The native Telegram `.message` is marked as the preserved top layer, and its `.time`, `.time-inner`, sending status, and message text remain untouched.
5. When a native `.bubble-tail` exists, the KT4 layer is inserted before that existing tail and the active bubble state aligns the tail to the bottom of the KT4 lower layer.
6. When no native `.bubble-tail` exists, KT4 does not create one, preserving Telegram consecutive-message grouping.
7. The KT4 lower layer uses `.message.kt4-message-display` styling with wrapping text, green translation background, and a visual-only `AI` affordance.
8. Rendering now updates a dedicated text child instead of rewriting the whole slot, so the AI button and structural markers survive state changes.
9. Archive, resolver, outgoing send, and translation persistence behavior are unchanged by this visual correction.

Validation notes:

1. `npm run build -w @kt4/desktop-main`
2. `node --test apps/desktop-main/test/telegram-runtime-injection.test.js apps/desktop-main/test/message-display-translation-resolver.test.js`
3. `npm test -w @kt4/desktop-main`

### P5 Conversation Open Reuse

Status: completed on `2026-04-12`.

1. On conversation switch, hydrate only visible/recent messages.
2. Prefer SQLite display translations.
3. Asynchronously fill only missing visible translations.
4. Do not trigger full historical backfill.

Implementation notes:

1. The Telegram runtime records conversation-open reuse as a distinct display trigger: `conversation_open_reuse`.
2. Conversation changes are detected from the current runtime/session snapshot and do not emit message-observed archive events.
3. Display refresh keeps the existing visible-message guard, so only near-viewport message candidates are resolved.
4. The main-process display translation IPC waits for any matching conversation archive hydration promise before resolving display translations.
5. The resolver still performs archive-first lookup for `message_display` rows before queueing missing visible translations.
6. Runtime diagnostics now expose trigger reason, cached count, queued count, conversation-open reuse trigger count, and reuse candidate count.

Validation notes:

1. `npm run build -w @kt4/desktop-main`
2. `node --test apps/desktop-main/test/telegram-runtime-injection.test.js apps/desktop-main/test/message-display-translation-resolver.test.js`

### P6 Diagnostics And Tests

Status: next.

Diagnostics:

1. visible message count
2. cached display translation count
3. queued translation count
4. completed translation count
5. failed translation count
6. skipped translation count
7. in-flight queue size
8. target language
9. selected provider

Required tests:

1. Incoming message gets display translation.
2. Outgoing KT4 translated send displays archived operator source text.
3. Outgoing message without archived source translates delivered/observed text.
4. Display translation does not update delivered-text fields.
5. Overlay nodes are not re-observed as messages.
6. Duplicate DOM scans do not create duplicate overlay nodes.
7. Startup baseline does not translate all visible history as new messages.
8. Bubble-native layout keeps native message above KT4 display layer.
9. Tail handling follows Telegram grouping: preserve/move existing tail, never create a tail for grouped messages without one.
10. The AI button is rendered as a visual affordance without invoking retranslation behavior.

### P7 Later Expansion

Out of current iteration unless explicitly reopened:

1. WhatsApp / LINE support
2. user-configurable display language
3. per-message retry button
4. show/hide translation toggle
5. translation correction workflow
6. plugin hot-update selector versioning

## Acceptance Criteria

1. Telegram visible incoming messages show default operator-readable translations.
2. Telegram visible outgoing messages show default operator-readable translations or archived operator source text.
3. Existing outgoing translated-send behavior remains unchanged.
4. Display translations persist locally and are reused after reopening the conversation.
5. No full-history backfill is triggered.
6. No duplicate overlay nodes appear after repeated scans or mutations.
7. Telegram native message remains the top layer and KT4 display content remains the lower layer.
8. Bubble tails stay aligned to the final lower layer only when Telegram originally renders a tail.
9. Tests cover archive purpose separation, resolver behavior, Telegram overlay DOM guards, and bubble-native layout rules.

## Resume Rule

When resuming this branch:

1. Read this file first.
2. Read `/Users/supen/.codex/skills/kt4-desktop-conversation-archive-governance/references/message-default-translation-overlay-2026-04-12.md`.
3. Keep archive authority in `desktop-main`.
4. Keep Telegram as the only platform until this iteration is stable.
5. Do not touch outgoing send policy unless a bug directly blocks display translation.
6. Do not implement full historical backfill.
