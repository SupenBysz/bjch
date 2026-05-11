# Release Version Log

This log records formal desktop release version changes. Do not record local debug builds or restart-only validation runs here.

| Date | Previous Version | New Version | Release Type | Build Or Package Command | Artifact | Verification | Commit | Tag |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-05-12 | 4.0.1 | 4.0.2 | PATCH | `npm run verify:desktop-shell`; `npm run build:desktop-shell`; `node scripts/package-windows-dir.mjs x64`; `node scripts/package-windows-msi.mjs x64`; `node scripts/package-windows-dir.mjs arm64`; `node scripts/package-windows-msi.mjs arm64` | `release/宝金出海-4.0.2-win-x64.msi`; `release/宝金出海-4.0.2-win-arm64.msi` | desktop-main 233 tests passed; MSI tables verified `ProductVersion=4.0.2`, install root `LocalAppDataFolder/Programs/BJCH`, no `ALLUSERS=1`, shortcut KeyPath uses HKCU, new per-user UpgradeCode; both MSI files extract successfully | pending | none |
| 2026-05-12 | 4.0.0 | 4.0.1 | PATCH | `npm run verify:desktop-shell`; `npm run build:desktop-shell`; `node scripts/package-windows-dir.mjs x64`; `node scripts/package-windows-msi.mjs x64`; `node scripts/package-windows-dir.mjs arm64`; `node scripts/package-windows-msi.mjs arm64` | `release/宝金出海-4.0.1-win-x64.msi`; `release/宝金出海-4.0.1-win-arm64.msi` | desktop-main 233 tests passed; MSI tables verified `ProductVersion=4.0.1`, same-version upgrade enabled, repair disabled, advertised shortcuts disabled, shortcut KeyPath uses HKLM | pending | none |
| _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ | _TBD_ |
