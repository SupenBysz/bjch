# Local Translation Input Preview Stage1 Plan V1

## Goal

Deliver only the first stage of input-box translation preview in platform conversations:

1. customize the conversation input area
2. show real-time forward translation preview above the native composer
3. support back-translation preview for semantic checking
4. use mock translation output only

This stage is for interaction validation, not translation quality validation.

## Product scope

### In scope

1. inject a preview panel above the native conversation composer
2. show two actions:
   - `翻译`
   - `回译`
3. while the operator types, debounce and produce:
   - forward translation preview
   - backward translation preview
4. derive customer target language from contact profile `language`
5. keep operator source language fixed to `zh-Hans-CN`
6. keep native composer editing behavior intact

### Out of scope

1. real translation API or SDK access
2. persisting preview output into SQLite
3. changing real send behavior
4. changing archive truth or translation archive truth
5. attachments
6. sentiment/persona/recommendation

## Language rules

1. operator source language:
   - fixed to `zh-Hans-CN`
2. customer target language:
   - use current conversation matched contact `language`
3. backward translation target:
   - fixed to `zh-Hans-CN`

If the current customer has no configured `language`, preview stays disabled and shows a missing-language hint.

## UX model

The native composer stays as the editing source of truth.

Preview layout:

1. toolbar row
   - `翻译`
   - `回译`
2. preview content area
   - shows translated preview or back-translation preview
3. native platform composer

Behavior:

1. user edits original text in the native composer
2. host observes input changes
3. debounce triggers local preview request
4. default view is `翻译`
5. switching to `回译` shows the reverse preview of the current translated text

Stage1 does not replace outgoing send payloads.

## Implementation boundaries

### Desktop-main responsibilities

1. resolve current conversation preview context
   - platform
   - accountId
   - conversationId
   - matched contact
   - customer target language
2. provide a local preview translation mock service
3. expose preload IPC for preview context and preview request

### Preload responsibilities

1. expose preview context query
2. expose local preview translation request

### Platform injection responsibilities

1. locate native composer
2. inject preview shell above composer
3. mirror native input text into preview request flow
4. render preview result
5. keep platform native input/send behavior intact

### Renderer responsibilities

None in stage1 unless absolutely required for a shared host control.

## Platform scope

Stage1 implementation target:

1. Telegram first

Reason:

1. input DOM is highly platform-specific
2. Telegram is the fastest path to validate the interaction
3. WhatsApp can reuse the finalized contract and structure in stage2 or later

## Frozen contracts for stage1

### Preview context

Suggested contract:

`getConversationTranslationPreviewContext()`

Output:

1. `platform`
2. `accountId`
3. `conversationId`
4. `matchedContactId`
5. `targetLang`
6. `targetLangLabel`
7. `sourceLang`
8. `enabled`
9. `disabledReason`

### Preview translation request

Suggested contract:

`requestLocalTranslationPreview(input)`

Input:

1. `platform`
2. `accountId`
3. `conversationId`
4. `sourceText`
5. `sourceLang`
6. `targetLang`
7. `mode`
   - `forward`
   - `backward`

Output:

1. `sourceText`
2. `sourceLangDetected`
3. `targetLang`
4. `translatedText`
5. `provider`
6. `mode`
7. `elapsedMs`

Stage1 provider is fixed mock output, for example:

- `mock-local-preview`

## Mock translation rules

Keep them deterministic and cheap.

### Forward

Preferred shape:

- `[${targetLang}] ${sourceText}`

### Backward

Preferred shape:

- `[回译] ${translatedText}`

The mock implementation must be stable and predictable, not clever.

## Phase plan

### P1. Freeze stage1 contracts

1. add contracts for preview context and local preview translation
2. keep them host-side only
3. do not connect real translation providers

### P2. Host-side mock preview service

1. implement preview context resolution in `desktop-main`
2. implement mock forward/backward preview service
3. expose preload IPC

### P3. Telegram composer injection

1. detect current native composer
2. inject preview shell above composer
3. observe native input text
4. debounce preview requests
5. render forward/backward preview

### P4. Stabilization

1. preserve IME behavior
2. preserve paste behavior
3. preserve native send behavior
4. preserve conversation switch behavior
5. disable preview when customer language is missing

## Suggested code cut-in

1. `packages/contracts/src/runtime-bridge.ts`
2. `packages/contracts/src/translation.ts`
3. `apps/desktop-preload/src/index.ts`
4. `apps/desktop-main/src/index.ts`
5. `apps/desktop-main/src/local-plugin-artifacts.ts`

## Validated Stable Baseline

This stage now has a validated baseline on Telegram under the current `<legacy-business-backend-domain>` environment:

1. left conversation-list extra-info tags render normally
2. top conversation header tags render normally
3. `编辑` opens the right-side contact profile form and loads data normally
4. composer preview shell renders above the native input box
5. `译文 / 回译 / 语言` controls render and remain interactive
6. customer language can be read from the current matched contact context

This validated baseline is the reference point for follow-up stage1 refinement. Do not regress the tag-rendering chain while adjusting composer preview layout or behavior.

## Acceptance

1. Telegram composer shows preview shell above the native input
2. typing Chinese updates mock translation preview in near real time
3. `翻译/回译` switching works
4. current customer language drives preview target language
5. when customer language is missing, preview is visibly disabled
6. native input, paste, and send are not broken

## Hard guards

1. do not persist preview results
2. do not alter outgoing send payload in stage1
3. do not connect real translation APIs or SDKs
4. do not widen this work into archive or analysis changes
5. do not start WhatsApp implementation before Telegram stage1 is stable

## Next phase handoff

Stage1 remains frozen as the validated mock-preview baseline.

The next approved phase is tracked separately here:

- `/Volumes/AiWorkSpace/KT/okt/_worktrees/kt4d-local-translation-input-preview-stage1/docs/local-translation-provider-integration-plan-v1.md`

That next phase is constrained to:

1. keep orchestration inside `kt4-desktop`
2. let the operator choose one current local translation channel
3. allow automatic fallback only to the remote runtime provider
4. keep old `kt-desktop` out of scope
