# Local Translation Provider Integration Plan V1

## Goal

On top of the validated Telegram composer preview baseline, move `kt4-desktop` from mock preview output to a real translation execution chain that stays entirely inside `kt4-desktop` orchestration.

This stage does **not** change other repositories. It only changes `kt4-desktop`.

## Research conclusions already frozen

1. `@kt4/translate-node-sdk` does not provide a local translation implementation.
2. `@kt4/translate-node-sdk` does not provide local-first scheduling or fallback policy.
3. `kt4-desktop` already owns the correct orchestration seam through `translationOrchestrator`.
4. The old `kt-desktop` repository is not a source of truth for this work.
5. Real local translation must be implemented as a desktop-side provider.
6. Automatic fallback is allowed only from the selected local channel to the remote runtime path.
7. `2026-04-11` follow-up research found the old desktop/admin Google helper and `kt-translate-gateway` `googlefree` provider both use Google Web API style translation, especially `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex`.
8. The current default `google-local` execution path should use the Google Web API client, not the hidden browser UI. The hidden browser surface is retained for a later correction/review track.

## Scope

### In scope

1. keep the existing `translationOrchestrator` as the single execution coordinator
2. replace mock `google-local` with a real desktop-side local Google translation provider
3. add a real remote fallback provider that calls the existing translation service/runtime endpoint through the KT-native client path
4. keep Telegram composer preview consuming the same orchestrated translation path
5. keep customer target language sourced from contact profile `language`
6. allow the operator to choose the current translation channel
7. when the selected local channel fails, fall back only to the remote provider

### Out of scope

1. changing any non-`kt4-desktop` repository
2. inventing a new translation service
3. adding automatic fallback across multiple local providers
4. persisting preview output
5. changing outgoing send payload in the current preview track
6. WhatsApp implementation
7. archive/persistence changes
8. analytics / sentiment / persona work
9. reviving old `kt-desktop` implementation assumptions

## Core execution model

### Selected provider model

The operator chooses one current translation channel.

Examples:

- `google-local`
- `gogopad-local` (future)
- other local providers (future)

The operator is **not** exposed to the full fallback chain.

### Fallback model

Execution order for a request:

1. execute the currently selected local provider
2. if it succeeds, return the result
3. if it fails, fall back directly to the remote runtime provider
4. if remote runtime also fails, surface a translation failure to the UI

There is no automatic local-provider-to-local-provider fallback.

## Architecture decision

### Translation orchestration stays in `kt4-desktop`

Keep the current layered model:

1. translation UI / preview shell
2. `desktop-main` translation request seam
3. `translationOrchestrator`
4. provider implementations

### Provider split

Planned providers:

1. `google-local`
   - real local Google Web API provider using `translate.googleapis.com` and `client=dict-chrome-ex`
2. `remote-runtime`
   - remote translation runtime provider
3. `gogopad-local`
   - future local provider slot, operator-selectable, not an automatic fallback step
4. `ai-context`
   - keep current context/reply slot separate from the basic preview track

## Google local provider plan

### Direction

Implement `google-local` as a desktop-side provider that calls the Google Web API endpoint directly from `desktop-main`.

The active endpoint is:

```text
GET https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl={sourceLang}&tl={targetLang}&dt=t&q={text}
```

The old hidden Google Translate UI driver remains in the codebase, but it is not the default execution path.

### Expected flow

1. normalize `sourceLang` and `targetLang`
2. call `translate.googleapis.com/translate_a/single` with `client=dict-chrome-ex`
3. parse Google array payloads such as `[[["Hello","你好",...]],null,"zh-CN"]`
4. preserve tolerant object-payload parsing for older `client=gtx&dj=1` style compatibility
5. return a standard `TranslationResultV1`

### Constraints

1. no old `kt-desktop` code reuse as source of truth
2. no direct browser-side business logic outside the current translation module boundary
3. direct Web API calls must be owned by `desktop-main`, not renderer or plugin scripts
4. provider must respect timeout and fail fast when the endpoint is unavailable or blocked
5. provider must expose failure clearly so the orchestrator can decide whether to fall back to `remote-runtime`

## Remote fallback provider plan

### Direction

Add a real remote provider inside `kt4-desktop` that calls the already existing translation runtime/service path.

### Current verified gap

As of `2026-04-11`, this stage is not yet activatable from `kt4-desktop` because:

1. the verified KT-side remote translation candidate is `kt-translate-gateway`
2. that gateway's client path is `POST /api/v1/translate`
3. its request contract is:
   - `request_id`
   - `text`
   - `source_lang`
   - `target_lang`
   - `tenant`
   - `strategy`
4. its response contract is:
   - `request_id`
   - `translated_text`
   - `provider`
   - `detected_lang`
   - `latency_ms`
   - `fallback_used`
   - `cache_hit`
5. the gateway enforces app-auth headers:
   - `X-App-Id`
   - `X-Timestamp`
   - `X-Nonce`
   - `X-Signature`
6. `kt4-desktop` client-side KT backend access is frozen to `<legacy-business-backend-domain>`
7. `POST https://<legacy-business-backend-domain>/api/v1/translate` currently returns `404 page not found`

Therefore `kt4-desktop` must not keep a fake-success remote fallback. Until `<legacy-business-backend-domain>` exposes a verified KT-native route for `POST /api/v1/translate`, `remote-runtime` should remain in an explicit unavailable state.

### Constraints

1. do not modify the remote service repository
2. do not redesign server contracts inside this stage
3. use the existing service as-is, through a typed desktop-side client or a minimal client wrapper
4. remote fallback is the only automatic downgrade path
5. KT backend access must stay on `<legacy-business-backend-domain>`
6. if `<legacy-business-backend-domain>` still lacks a verified runtime translation route, `remote-runtime` must fail explicitly instead of returning mock success

## Provider policy model

Recommended policy shape:

- `selectedPrimaryProvider`
- `remoteFallbackProvider`
- `remoteFallbackEnabled`

Behavior:

1. selected provider is chosen by operator
2. remote fallback remains fixed and internal
3. operator does not manually configure fallback order
4. operator may switch the current local channel manually after a failure

## Implementation phases

## Current execution status

1. `P1` is complete.
2. `P2` is complete for the current baseline:
   - Google Web API client for `translate.googleapis.com` + `client=dict-chrome-ex`
   - `google-local` driver defaults to the Web API client
   - browser surface fallback is disabled by default
   - hidden Google execution surface manager
   - Google UI driver
   - real `google-local` provider path in `desktop-main`
3. `P3` is still blocked by `<legacy-business-backend-domain>` missing `POST /api/v1/translate`; `remote-runtime` remains explicit unavailable.
4. `P5` baseline is complete:
   - Telegram composer preview now runs through `translationOrchestrator`
   - forward/backward preview stays on the validated shell
5. `P6` groundwork is now in place:
   - preview context exposes `selectedProvider`
   - preview context exposes `selectedProviderLabel`
   - preview context exposes `availableLocalProviders`
   - toolbar shows the current provider as a read-only pill
6. provider switching UI is now implemented:
   - clicking the provider pill opens a local-provider menu when more than one local provider is available
   - selecting a provider uses the desktop-side provider-selection IPC seam
   - when only one real local provider is available, the pill remains disabled
7. source-language mode switching is now implemented:
   - the Telegram composer toolbar exposes a two-option source-language control: `自动检测` or the fixed operator source language
   - `自动检测` sends the current input text through the selected provider with source language `auto`
   - specified source language keeps the existing fixed operator source language path
   - backward preview uses the forward result's detected source language when available, and never targets `auto`
   - customer target language selection stays on the existing contact `language` save path

### P1. Freeze contracts and policy

1. freeze translation channel selection model
2. freeze provider identifiers for the new execution chain
3. freeze remote fallback semantics
4. freeze stage boundaries in skill/docs

### P2. Real `google-local` provider design

1. replace the current mock `google-local` provider with a real desktop-side Google Web API provider
2. freeze `translate.googleapis.com` + `client=dict-chrome-ex` as the default local API path
3. keep the hidden execution-surface lifecycle as a retained non-default path
4. freeze timeout / failure contract
5. do not touch UI send-chain behavior yet

### P3. Real remote fallback provider

1. replace the current mock remote fallback provider with a real service-backed provider
2. keep it behind the existing orchestrator
3. keep remote fallback semantics fixed
4. do not expose remote/provider chain editing to the operator

### P4. Orchestrator policy update

1. keep the selected provider model as the only user-controlled translation channel choice
2. remove any expectation of local-provider-to-local-provider automatic fallback
3. keep remote fallback as the only automatic downgrade path

### P5. Composer preview integration

1. switch Telegram composer preview from mock preview service to orchestrated provider execution
2. preserve current stable preview shell and language picker behavior
3. keep preview non-persistent and non-send-rewriting in this phase

### P6. Channel switching

1. expose selected translation channel in the desktop-side preview context
2. allow operator switching without exposing fallback-chain editing
3. after switching, use the newly selected local provider immediately

### P7. Input source-language auto-detection

1. keep customer target language sourced from contact profile `language`
2. expose the fixed operator source-language label in `ConversationTranslationPreviewContextV1`
3. render `自动检测 / 指定源语言` as a mutually exclusive composer control
4. when `自动检测` is active, call the selected provider with source language `auto`
5. when specified source language is active, keep using the fixed operator source language
6. for backward preview, prefer the detected source language returned by the forward translation and fall back to the fixed operator source language

## Suggested code cut-in

1. `packages/contracts/src/translation.ts`
2. `packages/translation/src/providers.ts`
3. `packages/translation/src/orchestrator.ts`
4. `apps/desktop-main/src/index.ts`
5. `apps/desktop-main/src/conversation-translation-preview.ts`
6. `apps/desktop-main/src/local-plugin-artifacts.ts`
7. `apps/desktop-preload/src/index.ts`

## Hard guards

1. do not modify non-`kt4-desktop` repositories
2. do not bring old `kt-desktop` implementation back as execution truth
3. do not persist preview output in this stage
4. do not replace outgoing send payload in this stage
5. do not add automatic fallback across multiple local providers
6. do not widen into WhatsApp before Telegram is stable
7. keep KT backend access on `<legacy-business-backend-domain>`
8. do not let SDK/client research override the desktop-owned orchestration model

## Acceptance target for this planning stage

This planning stage is complete when:

1. current stage1 stable baseline remains the reference point
2. the next execution stage is frozen as:
   - selected local provider
   - only remote automatic fallback
   - real local Google UI provider
3. the plan is linked from the active skill snapshot so future work does not drift
