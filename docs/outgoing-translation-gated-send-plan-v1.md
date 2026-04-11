# Outgoing Translation-Gated Send Plan V1

Snapshot date: `2026-04-11`

Branch context: `feat/message-local-persistence-loop`

## Implementation Status

`2026-04-11` current state:

1. `P0` requirement freeze is complete.
2. `P1` contract and bridge are wired:
   - `RuntimeOutgoingPrepareRequestV1`
   - `RuntimeOutgoingPrepareResultV1`
   - preload `kt3RuntimeBridge.prepareOutgoing(...)`
   - main IPC `kt3-desktop:runtime-prepare-outgoing`
   - plugin capability `outgoing.prepare`
3. `P2` host preparation pipeline is wired in `desktop-main`:
   - appends `message.outgoing.draft`
   - appends `translation.requested`
   - executes the selected local translation provider through the orchestrator
   - appends `translation.completed` on non-empty translation
   - evaluates send gate using a translated preflight event
   - appends `message.outgoing.preflight` only when allowed
   - appends `message.outgoing.failed` when validation, translation, or send gate blocks
4. `P3` archive schema and materialization are wired:
   - schema v2 adds `delivered_text`
   - schema v2 adds `delivered_lang`
   - schema v2 adds `translation_status_latest`
   - schema v2 adds `delivery_status_latest`
   - current-message materialization preserves original source text while tracking actual delivered text
   - open-conversation and context-query results expose the new fields

Next implementation step: `P4 Telegram Adapter Send Intercept`.

## Background

The current message persistence iteration has already moved local chat archive authority into `desktop-main`:

1. `ConversationEventV1` is the standard event contract.
2. `conversationArchiveRuntime.append(event)` persists append-only events, current message state, translations, and attachment metadata into local SQLite.
3. Outgoing `clientMessageId -> messageId` promotion has been implemented so draft/preflight rows can reconcile with the platform sent echo.
4. Telegram live DOM observation now emits conservative `message_observed` signals and avoids archiving already-loaded visible history on startup.

The new business rule changes the outgoing send path:

1. Before a user message leaves the platform page, it must be translated.
2. If translation fails, sending must be blocked.
3. If translation succeeds, the actual platform send payload must be the translated text, not the original text.
4. The archive must preserve enough facts to distinguish:
   - original operator input
   - translated result
   - actual platform-delivered text
   - failed/blocked send attempts

This is a send-chain requirement, not just an archive write requirement.

## Old Client Findings

The old `kt-desktop` behavior is useful as a business reference but must not be copied as a runtime model.

Observed old-client behavior:

1. `PublicKT-Alpha` exposes `_utils.translateAndSendMsg(peerId, msgText, ...)`.
2. The function resolves the peer language, creates a translation lock, translates the original text, and only then calls platform-specific `inputTranslate(...)`.
3. On translation failure, the old client shows an error, restores the original text into the input box, and does not send.
4. On translation success, `sendAfterTrans(...)` sends the translated text.
5. If the translated result still contains Chinese while the target language should not, the old client blocks sending and puts the result back into the input box for review.
6. Platform adapters intercept send differently:
   - WhatsApp intercepts send button clicks and then calls `_utils.translateAndSendMsg`.
   - Telegram patches the platform internal send call to invoke `window.translateAndSendMsg(...)`.
   - LINE intercepts Enter, clears the input, and replays send after translation.

Old-client hot-update model:

1. Plugin definitions are aggregated into a large `plugin.json`.
2. Runtime plugins and debug plugins are merged and injected by URL/app type.
3. Debug plugins can be installed/uninstalled at runtime.
4. `.asar` packages can be downloaded and selected as versioned client bundles.
5. Plugins can include response patch rules.

Old-client limitations that KT3 must avoid:

1. Platform scripts carry business policy, translation policy, send policy, and DOM adaptation in one large script.
2. Plugins use broad `sendToHost/sendToHostSync` style access.
3. Response patch is implicit and hard to audit.
4. Business facts are not cleanly separated from platform page mechanics.
5. Hot update can alter too much runtime behavior without a narrow capability boundary.

## Accepted Direction

KT3 should inherit the old client's business semantics:

1. translation failure blocks sending
2. translation success sends translated text
3. original text must be recoverable and auditable

KT3 must not inherit the old client's large-script authority model.

The split is:

1. Platform adapter owns page mechanics:
   - read current input
   - intercept native send
   - request host send preparation
   - replace composer with approved send text
   - trigger platform-native send
   - observe the platform sent echo
2. `desktop-main` owns business truth:
   - archive draft/preflight/sent/failed events
   - execute translation through the orchestrator
   - enforce translation-gated send policy
   - evaluate send gate/risk policy
   - return the actual text allowed to be sent
   - reconcile local `clientMessageId` with platform `messageId`

## Iteration Requirements

### Functional Requirements

1. When translation is enabled for the conversation, the platform's native send action must be intercepted before the original text can leave the page.
2. A non-empty original text must enter the host preparation flow with a local `clientMessageId`.
3. If the target customer language is missing, sending must be blocked.
4. If the selected translation provider fails or returns empty translated text, sending must be blocked.
5. If translation succeeds, send gate/risk policy must evaluate the translated result and original context before final allow.
6. If host preparation returns blocked, the platform adapter must not trigger native send.
7. If host preparation returns allowed, the platform adapter must replace the composer content with `sendText`, where `sendText` is the translated text.
8. The platform adapter must trigger the platform-native send only after the composer contains the translated text.
9. The final `message.outgoing.sent` fact must be persisted only after a platform sent echo or confirmed sent result is observed.
10. The input box should preserve or restore the original text when the send is blocked before platform send.

### Archive Requirements

The archive must record all relevant send-chain facts:

1. `message.outgoing.draft`
   - original input text
   - `clientMessageId`
   - source mode: `auto` or `specified`
   - requested source language
   - target language
   - selected provider
   - translation status `pending`
2. `translation.requested`
   - original input text
   - source/target language
   - provider
   - request id
   - `clientMessageId`
3. `translation.completed`
   - original input text
   - translated text
   - detected source language
   - target language
   - provider
   - `clientMessageId`
4. `message.outgoing.preflight`
   - original input text
   - translated text
   - actual delivered text candidate
   - translation status `completed`
   - send gate decision
5. `message.outgoing.sent`
   - platform `messageId`
   - `clientMessageId`
   - original input text
   - translated text
   - delivered text
   - sent time
6. `message.outgoing.failed`
   - original input text
   - failed stage: `translation`, `send_gate`, or `platform_send`
   - reason code
   - no delivered text

### Current-Message Snapshot Requirements

The existing `conversation_message` row can already store original and latest translated text:

1. `source_text`
2. `translated_text_latest`
3. `translated_target_lang_latest`
4. `message_state`

For this iteration, the implementation should add a narrow schema extension so the current row can tell what actually left the platform:

1. `delivered_text`
2. `delivered_lang`
3. `translation_status_latest`
4. `delivery_status_latest`

Meaning:

1. `source_text`: original operator input
2. `translated_text_latest`: latest translated result
3. `translated_target_lang_latest`: target language for the translation
4. `delivered_text`: actual text sent to the platform, normally the translated text
5. `delivered_lang`: language of the delivered text
6. `translation_status_latest`: `pending | completed | failed`
7. `delivery_status_latest`: `blocked | preflight | sent | failed`

The append-only event payload remains the richer audit trail.

## Capability Design

Do not overload `sendGate.evaluate` into a translation-and-send transaction.

`sendGate.evaluate` should remain the policy gate for an already-prepared outgoing message.

Add a host-owned preparation capability in the runtime bridge:

```text
outgoing.prepare
```

Suggested request shape:

```ts
interface RuntimeOutgoingPrepareRequestV1 {
  occurredAt: string;
  platform: string;
  viewId: string;
  accountId: string;
  conversationId: string;
  clientMessageId: string;
  sourceText: string;
  sourceMode: 'auto' | 'specified';
  requestedSourceLang?: string;
  targetLang?: string;
  provider?: 'google-local' | 'gogopad-local';
  replyToMessageId?: string;
}
```

Suggested result shape:

```ts
interface RuntimeOutgoingPrepareResultV1 {
  allowed: boolean;
  mode: 'assist' | 'warn' | 'strict';
  clientMessageId: string;
  sourceText: string;
  translatedText?: string;
  sendText?: string;
  targetLang?: string;
  detectedSourceLang?: string;
  provider?: string;
  translationId?: string;
  reasonCode?: string;
  message?: string;
}
```

Host-side rule:

1. `allowed = true` only when `sendText` is non-empty.
2. In normal translated-send mode, `sendText` must equal the translated text.
3. Missing customer language blocks the send.
4. Translation failure blocks the send.
5. Send gate failure blocks the send after translation succeeds.

## Hot Update Support

The design supports later dynamic hot update if authority is split correctly.

Hot-updatable plugin scope:

1. platform DOM selectors
2. composer read/write logic
3. send button and Enter interception
4. platform-native send replay
5. platform sent-echo observation
6. page-level preview shell placement
7. response patch rules, only if explicitly declared and separately revocable

Not hot-updatable by platform plugin:

1. SQLite schema migrations
2. translation-gated send policy
3. archive event semantics
4. send gate/risk semantics
5. provider credential handling
6. private sync/cloud sync behavior
7. direct database writes

This matches the KT3 plugin direction:

1. official plugin truth comes from `kt3-plugin-registry`
2. debug override truth comes from `kt3-plugin-control-service`
3. artifacts are checksum verified before execution
4. debug override can reinject runtime/styles
5. transport tap whitelist has explicit official/debug/builtin merge rules
6. plugins call narrow async capabilities instead of arbitrary `sendToHost`

## Iteration Plan

### P0 Requirement Freeze

Status: completed.

1. Freeze this document as the local SSOT for outgoing translation-gated send.
2. Update the conversation archive skill reference to point to this iteration.
3. Confirm no implementation starts by reintroducing old `sendToHost/sendToHostSync` style plugin authority.

### P1 Contract And Bridge

Status: completed.

1. Add `RuntimeOutgoingPrepareRequestV1` and `RuntimeOutgoingPrepareResultV1` contracts.
2. Add a preload/main bridge channel for runtime outgoing preparation.
3. Add `outgoing.prepare` to the plugin capability vocabulary if the plugin contract is updated in the same slice.
4. Keep `sendGate.evaluate` as an internal step inside host preparation.

### P2 Host Preparation Pipeline

Status: completed.

1. Implement `prepareOutgoingMessageWithTranslation(...)` in `desktop-main`.
2. Append `message.outgoing.draft` before translation.
3. Execute translation through the existing `translationOrchestrator`.
4. On translation success, append `translation.completed`.
5. Evaluate send gate with a preflight event that includes original and translated text.
6. On allowed, append `message.outgoing.preflight` and return `sendText`.
7. On blocked/failed, append `message.outgoing.failed` and return `allowed: false`.

### P3 Archive Schema And Materialization

Status: completed.

1. Add a schema migration for:
   - `delivered_text`
   - `delivered_lang`
   - `translation_status_latest`
   - `delivery_status_latest`
2. Update message materialization to carry these fields.
3. Update archive runtime read/write row mapping.
4. Add regression tests for:
   - translation failure creates failed current state and no sent state
   - translation success stores original, translated, and delivered text distinctly
   - platform sent echo promotes `clientMessageId` to real `messageId`

### P4 Telegram Adapter Send Intercept

Status: planned.

1. Replace direct `requestSendGate` usage in Telegram page runtime with outgoing preparation.
2. Keep original text in the composer if preparation is blocked.
3. Replace composer content with `sendText` before native platform send when preparation is allowed.
4. Trigger platform-native send only after the replacement is observable in the composer.
5. Preserve existing translation preview behavior.

### P5 Sent Echo Confirmation

Status: planned.

1. Reuse the current Telegram live message observer for outgoing sent echo.
2. Ensure observed outgoing sent events include `clientMessageId` if available.
3. If Telegram Web does not expose a direct `clientMessageId`, use a bounded pending-send matcher:
   - same conversation
   - outgoing direction
   - delivered text match
   - recent send window
4. Persist final `message.outgoing.sent` only after echo/confirmation.
5. Keep unmatched preflight rows visible as diagnostics, not final sent facts.

### P6 Diagnostics And Verification

Status: planned.

1. Extend runtime diagnostics with outgoing preparation counts:
   - prepared
   - blocked by translation
   - blocked by send gate
   - sent echo matched
   - sent echo unmatched
2. Extend the existing archive readback debug panel only if needed for validation.
3. Run:
   - `npm test -w @kt3/desktop-main`
   - `npm run type-check -w @kt3/desktop-renderer`
   - `npm run verify:desktop-shell`
4. Manually validate with a safe Telegram test conversation before broadening.

## Acceptance Criteria

1. Translation failure blocks platform sending.
2. Translation success sends the translated text, not the original text.
3. Original input is preserved in append-only events and current message state.
4. Delivered text is queryable separately from original input.
5. `message.outgoing.sent` is only final after platform sent echo or confirmed send result.
6. Local SQLite contains one final current sent row after `clientMessageId -> messageId` promotion.
7. Plugin adapter can be hot updated for DOM/send-action changes without changing archive policy.
8. No new renderer-owned archive truth is introduced.
9. No old-client `sendToHost/sendToHostSync` compatibility layer is introduced.

## Risks

1. Telegram Web may not expose a stable identifier linking prepared sends to sent echoes.
2. Replacing composer content must preserve platform input events, selection, and IME behavior.
3. A stale preview result must not be treated as a successful send preparation result.
4. Missing customer language must be handled as blocked rather than silently sending original text.
5. Response patch should remain explicitly controlled; otherwise the new plugin system may recreate old-client risks.

## Handoff

When resuming this slice:

1. Read this document first.
2. Re-read `docs/plugin-capability-api-v1.md`, `docs/plugin-resolve-debug-override-v1.md`, and `docs/plugin-transport-tap-v1.md`.
3. Inspect current branch `feat/message-local-persistence-loop`.
4. Preserve the existing archive authority in `desktop-main`.
5. Implement `outgoing.prepare` before touching Telegram native send replay.
6. Keep old `kt-desktop` scripts as reference behavior only.
