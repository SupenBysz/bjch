# Message Default Translation Overlay Plan V1

Snapshot date: `2026-04-12`

Branch: `feat/message-default-translation-overlay`

## Background

KT3 Desktop already has these foundations:

1. Telegram message observation can emit `message.incoming` and `message.outgoing.sent`.
2. Local SQLite conversation archive stores current message facts and translation facts in `desktop-main`.
3. Outgoing translation-gated send is validated:
   - translation failure blocks platform native send
   - translation success sends translated text, not the operator's original input
   - archive preserves `sourceText`, translated text, `deliveredText`, translation status, and delivery status
4. `google-local` now defaults to `translate.googleapis.com/translate_a/single` with `client=dict-chrome-ex`.

The new requirement is separate from composer preview:

> In the conversation area, every message should show its corresponding translation by default, regardless of whether the message was sent by the customer or by the operator.

## Outcome

The conversation area should display a KT3-owned translation line for visible messages:

1. Incoming customer messages keep the platform original text and show an operator-readable translation.
2. Outgoing operator messages keep the platform delivered text and show the corresponding operator-readable text.
3. Translation display is automatic for visible messages and newly observed messages.
4. Historical translations are reused from local SQLite whenever possible.
5. Missing display translations are filled asynchronously through the desktop translation orchestrator.
6. Translation display failure never blocks sending, receiving, or native platform interaction.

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
4. For KT3 translation-gated sends, this means a platform bubble like `test test test` can show the original Chinese operator text below it.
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

Runtime responsibilities:

1. Observe visible message bubbles.
2. Attach stable KT3-owned translation containers.
3. Request display translations in batches.
4. Render ready/pending/failed state.
5. Avoid duplicate DOM inserts.
6. Never own archive truth.

## DOM Overlay Rules

1. Inject a KT3-owned child node inside or immediately below the native bubble.
2. Use a stable marker such as `data-kt3-message-display-translation`.
3. Preserve platform layout and pointer behavior.
4. Keep text compact:
   - incoming: muted helper line under the customer message
   - outgoing: muted helper line under the delivered text
5. Do not use the existing composer preview shell.
6. Do not treat the display overlay as a message node during message observation.
7. Overlay nodes must be excluded by the current `isKt3InjectedNode` checks.

## Iteration Plan

### P0 Requirement Freeze And SSOT

Status: current.

1. Freeze this plan.
2. Link it from the active skill.
3. Keep this branch isolated from outgoing-send behavior changes.

### P1 Archive Model

1. Add translation purpose support or a dedicated display translation table.
2. Add migration coverage.
3. Add query helpers for message display translations.
4. Prove display translations do not overwrite send-preparation or delivered-text fields.

### P2 Host Display Translation Resolver

1. Add a desktop-main resolver for batch message display translations.
2. Implement source resolution:
   - outgoing archived `sourceText`
   - outgoing `deliveredText`
   - observed DOM text
3. Add in-flight dedupe by conversation/message/source hash/target/purpose.
4. Add concurrency limits.
5. Persist completed display translations.

### P3 Telegram Runtime Overlay

1. Collect visible message candidate nodes.
2. Attach a stable display translation slot.
3. Batch request host display translations.
4. Render cached translations immediately.
5. Render pending and failed states without layout jump.
6. Ensure KT3 overlay nodes are ignored by message observation.

### P4 New Message Realtime Loop

1. When incoming messages are observed, request display translation.
2. When outgoing sent echoes are matched, request display translation.
3. Reuse `clientMessageId -> messageId` promotion for outgoing KT3 sends.
4. Do not duplicate translations when a temporary Telegram id is later replaced by a stable id.

### P5 Conversation Open Reuse

1. On conversation switch, hydrate only visible/recent messages.
2. Prefer SQLite display translations.
3. Asynchronously fill only missing visible translations.
4. Do not trigger full historical backfill.

### P6 Diagnostics And Tests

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
2. Outgoing KT3 translated send displays archived operator source text.
3. Outgoing message without archived source translates delivered/observed text.
4. Display translation does not update delivered-text fields.
5. Overlay nodes are not re-observed as messages.
6. Duplicate DOM scans do not create duplicate overlay nodes.
7. Startup baseline does not translate all visible history as new messages.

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
7. Tests cover archive purpose separation, resolver behavior, and Telegram overlay DOM guards.

## Resume Rule

When resuming this branch:

1. Read this file first.
2. Read `/Users/supen/.codex/skills/kt3-desktop-conversation-archive-governance/references/message-default-translation-overlay-2026-04-12.md`.
3. Keep archive authority in `desktop-main`.
4. Keep Telegram as the only platform until this iteration is stable.
5. Do not touch outgoing send policy unless a bug directly blocks display translation.
6. Do not implement full historical backfill.
