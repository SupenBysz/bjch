# Client Announcements Window Iteration Progress

## Goal

Top toolbar announcement entry opens a complete draggable announcement center window. Homepage announcement entry opens an in-page themed modal for announcement content. Neither entry should use a dropdown/menu-like panel.

## Scope Guard

- Do not push this branch.
- Do not change announcement service contracts unless the current IPC cannot support the required behavior.
- Do not change unrelated homepage layout, navigation, platform workspace, or quick phrase behavior.
- Do not add out-of-scope functions such as announcement editing, pagination, permissions, or social quick input.

## Completed

- Added reusable renderer announcement content view: `apps/desktop-renderer/src/components/shared/AnnouncementContent.tsx`.
- Reworked `AnnouncementListApp` into a full announcement center with filters, list, detail, refresh, read marking, dismiss, and action handling.
- Changed the main-process toolbar announcement window from a small top-right floating panel into a centered resizable themed child window.
- Exposed `consumeFirstModalAnnouncement` through preload for renderer-owned first-seen announcement modal display.
- Changed homepage announcement click and keyboard activation to open a themed in-page modal instead of a separate `BrowserWindow` detail popup.
- Added announcement center and shared content styles that follow the existing window theme variables.

## Current Files Touched In This Iteration

- `apps/desktop-main/src/index.ts`
- `apps/desktop-preload/src/index.ts`
- `apps/desktop-renderer/src/App.tsx`
- `apps/desktop-renderer/src/AnnouncementListApp.tsx`
- `apps/desktop-renderer/src/components/shared/AnnouncementContent.tsx`
- `apps/desktop-renderer/src/styles.css`

## Verification Status

- Passed: `npm run type-check:apps`.
- Passed: `npm run test:desktop-main` with 207 tests.
- Passed: `npm run package:mac:dir`.
- Passed: `git diff --check`.
- Launched: `release/KT4 Desktop Client-darwin-arm64/KT4 Desktop Client.app` with `--remote-debugging-port=9223`.

## Next Step If Interrupted

Visually check toolbar announcement center, homepage announcement modal, light theme, dark theme, drag area, refresh, read marking, and dismiss in the launched app.
