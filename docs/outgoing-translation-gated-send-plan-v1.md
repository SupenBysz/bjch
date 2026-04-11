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
5. `P4` Telegram adapter send intercept is wired:
   - fallback fixture and local artifact fixture call `outgoing.prepare`
   - live Telegram runtime intercepts Enter and send-button sends before native platform send
   - successful preparation writes host-approved `sendText` into the composer and replays native send
   - blocked/failed preparation leaves the original input in place and does not trigger native send
6. `P5` final sent echo reconciliation is wired:
   - live runtime keeps a short-lived pending echo record after successful preparation
   - outgoing DOM sent echo matching the delivered text receives `clientMessageId`
   - echo payload preserves original source text, translated text, delivered text, target/detected language, translation id, translation status, and delivery status
   - archive promotion can merge draft/preflight rows with the platform `messageId`
7. `P6` diagnostics are wired for the live Telegram path:
   - `window.__kt3ForceOutgoingSendProbe()` refreshes binding/observation and returns the current send-chain diagnostic snapshot
   - `window.__kt3TelegramOutgoingSendDebug` records bind, prepare, block, write, native replay, pending echo, and echo-match state
   - translation preview probe output now includes the outgoing send diagnostic snapshot
   - automated tests assert the diagnostic probe and the key send-chain status updates
   - real Telegram blocked-path validation confirms translation failure prevents native send and appends draft/requested/failed archive events
   - Telegram composer extraction now prefers `#editable-message-text` and filters placeholder/clone nodes before preview, preparation, and archive source text use
   - `google-local` now defaults to `translate.googleapis.com/translate_a/single` with `client=dict-chrome-ex`
   - Saved Messages direct `prepareOutgoing` validation now returns `allowed: true` with translated English `sendText`
   - Saved Messages native replay validation now confirms one prepare, one native replay, translated text on platform, sent echo match, and SQLite promotion to real Telegram `messageId`

Next implementation step: clean up verification-only diagnostics if desired, then broaden the same successful translated-send path beyond Saved Messages.

## P6 Diagnostics And Verification

The live Telegram adapter now exposes page-local diagnostics only. This does not add new plugin authority or renderer-owned archive truth.

Diagnostic entry points:

1. `window.__kt3ForceOutgoingSendProbe()`
   - refreshes the preview shell and outgoing send binding
   - schedules live message observation
   - returns the latest diagnostic snapshot
2. `window.__kt3TelegramOutgoingSendDebug`
   - stores the latest snapshot for repeat inspection
3. `window.__kt3ForceTranslationPreviewProbe()`
   - still returns preview placement state
   - now includes `outgoingSend`

Snapshot fields cover:

1. bind state: detected input, detected send button, bind count
2. preparation state: `clientMessageId`, source mode, source language request, target language, provider
3. block/failure state: reason code, message, failed stage, blocked count
4. send state: actual `sendText` length, native replay success/failure, replay count
5. reconciliation state: pending echo count, matched echo `clientMessageId`, platform `messageId`
6. observation state: baseline status, emitted count, fingerprint count

Manual verification checklist:

1. Open a real Telegram conversation in `kt3-desktop`.
2. Open page DevTools for that WebContents.
3. Run `window.__kt3ForceOutgoingSendProbe()` and confirm:
   - `status` is `bound`
   - `input` is non-null
   - `sendButton` is non-null when Telegram exposes a visible send button
4. Type an original source message and send by Enter or the send button.
5. Confirm the native send does not occur before `outgoing.prepare` returns.
6. For a successful translation, confirm:
   - `status` becomes `native_replayed` or then `echo_matched`
   - `lastPrepareAllowed` is `true`
   - `lastSendTextCharCount` is the translated text length
   - the platform-visible sent bubble contains the translated text
   - the final echo snapshot has `lastEchoClientMessageId` and `lastEchoMessageId`
7. For a forced translation failure or missing target language, confirm:
   - `status` becomes `blocked` or `prepare_failed`
   - native Telegram send does not happen
   - the original input remains available for operator correction
8. Open the archived conversation and confirm:
   - original input is preserved as source text
   - translated/delivered text is the actual platform-sent text
   - translation and delivery statuses reflect completed/sent or failed/blocked

`2026-04-11` real Telegram validation result:

1. Environment: authenticated Telegram Web session in `kt3-desktop`, Saved Messages conversation.
2. Probe: `window.__kt3ForceOutgoingSendProbe()` reached `status: "bound"` with `bridge.prepareOutgoing` available after rebuilding `desktop-preload`.
3. Failure-path send attempt: translation provider failed with `remote_runtime_unavailable:missing_kt_native_gateway_route`.
4. Result: native Telegram send was blocked; composer retained the operator input; diagnostics recorded `blockedCount: 1`, `lastPrepareAllowed: false`, `lastPrepareMode: "strict"`, and `lastPrepareReasonCode: "translation_failed"`.
5. Archive result: SQLite contains `message.outgoing.draft`, `translation.requested`, and `message.outgoing.failed`; no `message.outgoing.sent` was written for the blocked attempt.
6. Defect found and fixed: Telegram Web's `#message-input-text` wrapper can include `span.placeholder-text` and `.custom-scroll.input-scroller.clone`, so reading the wrapper polluted `sourceText` with placeholder/clone text. The runtime now prefers `#editable-message-text`, filters placeholder/clone nodes, and uses the same clean writable node for preview, preparation, and translated-text replay.
7. Post-fix retest: Saved Messages bound to `#editable-message-text`; diagnostics reported source length equal to the test text length while the wrapper still contained placeholder/clone text; SQLite `message.outgoing.draft` and `message.outgoing.failed` preserved clean `sourceText` only.
8. Provider route update: `google-local` was switched from hidden Google Translate UI execution to `translate.googleapis.com/translate_a/single?client=dict-chrome-ex`.
9. Direct prepare retest: Saved Messages `bridge.prepareOutgoing(...)` returned `allowed: true`, `detectedSourceLang: "zh-CN"`, provider `google-local`, and `sendText` equal to the translated English text.
10. Successful native replay validation: Saved Messages sent the translated English text, not the original Chinese input; diagnostics recorded `prepareCount: 1`, `replayCount: 1`, `echoMatchedCount: 1`, and `lastEchoMessageId: "162249"`.
11. Archive validation: SQLite contains the final `message.outgoing.sent` row with `message_id = "162249"` and `client_message_id = "telegram-live-client-1775937307177-f5lwbj"`; the current-message row preserves Chinese `source_text`, English `delivered_text`, `translation_status_latest = "completed"`, and `delivery_status_latest = "sent"`.
12. Defects found and fixed during successful-send validation:
   - replay guard is shared on `window.__kt3TelegramOutgoingSendReplayGuard` so repeated runtime injection closures do not re-intercept the native replay click
   - pending echo match window is extended to `45s` and can run a direct pending-echo scan
   - Telegram `with-meta` text containers are no longer removed by an over-broad `[class*="meta"]` cleanup selector
   - temporary Telegram outgoing ids such as `.000001` / `-000001` are deferred so final sent facts prefer the stable platform `messageId`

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

Status: completed.

1. Replace direct `requestSendGate` usage in Telegram page runtime with outgoing preparation.
2. Keep original text in the composer if preparation is blocked.
3. Replace composer content with `sendText` before native platform send when preparation is allowed.
4. Trigger platform-native send only after the replacement is observable in the composer.
5. Preserve existing translation preview behavior.

### P5 Sent Echo Confirmation

Status: completed.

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

Status: diagnostics wired; real Telegram blocked-path validation completed; direct successful `prepareOutgoing` validation completed with the Google Web API provider; Saved Messages native replay and echo promotion are validated end to end.

1. Runtime diagnostics now include:
   - composer/send-button binding
   - preparation request facts
   - blocked/failed preparation
   - translated composer write
   - native replay result
   - pending echo count
   - sent echo match ids
2. Page-local validation entry points:
   - `window.__kt3ForceOutgoingSendProbe()`
   - `window.__kt3TelegramOutgoingSendDebug`
   - `window.__kt3ForceTranslationPreviewProbe().outgoingSend`
3. Automated validation run:
   - `npm test -w @kt3/desktop-main`
4. Real-client validation completed for translation failure:
   - native send is blocked
   - original input remains in the composer
   - archive records draft/requested/failed without sent
   - `sourceText` extraction filters Telegram placeholder and clone DOM
   - post-fix Saved Messages retest recorded clean `sourceText` for draft/failed rows even though the Telegram wrapper still exposed placeholder/clone text
5. Real-client direct preparation validation completed for successful translation:
   - `google-local` calls `translate.googleapis.com/translate_a/single` with `client=dict-chrome-ex`
   - Saved Messages `prepareOutgoing` returned `allowed: true`
   - `sendText` was the translated English text, not the original Chinese input
6. Native replay validation completed:
   - Saved Messages native send replay sent the translated English text to the platform, not the original Chinese text
   - the final validation recorded `prepareCount: 1`, `replayCount: 1`, `echoMatchedCount: 1`, `pendingEchoCount: 0`
   - the final validation promoted `clientMessageId` to the real Telegram `messageId` `162249`
7. Observer hardening completed:
   - sent echo matching strips trailing Telegram UI time text before comparing delivered text
   - Telegram numeric message DOM ids are accepted when attached to message-like nodes
   - `.Message.message-list-item` and id-bearing message nodes are included in live observation candidates
   - message-like attribute and text mutations now reschedule live observation
   - Telegram text extraction avoids deleting `with-meta` text containers
   - temporary outgoing ids are deferred until the stable Telegram message id appears
8. Still pending:
   - broaden validation beyond Saved Messages when external-chat testing is explicitly allowed
   - run broader renderer/shell checks only if the next change touches renderer UI or shell packaging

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
5. Continue with real Telegram successful-send native replay and echo-promotion validation through `window.__kt3ForceOutgoingSendProbe()`.
6. Keep old `kt-desktop` scripts as reference behavior only.
