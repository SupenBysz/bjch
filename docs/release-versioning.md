# Release Versioning

This project follows the locked desktop release versioning standard from the global `kt4-release-versioning` skill.

## Project Type

Desktop client.

## Authoritative Version Source

```text
package.json.version
```

The desktop source of truth is the authorized desktop source workspace. Do not use stale snapshots or temporary worktrees as the version source.

## When To Bump

- Do not bump for local debug runs, tests, restarts, CDP checks, or temporary validation builds.
- Bump `PATCH` for fixes and packaging corrections.
- Bump `MINOR` for new client features.
- Bump `MAJOR` only for breaking runtime or compatibility changes.
- Formal pkg/msi delivery must use a bumped version when the package contains user-facing changes.

## Release Checklist

1. Confirm the release type and target version.
2. Update `package.json.version`.
3. Run the required typecheck/build commands.
4. Build macOS pkg and Windows msi installers when requested.
5. Verify installer filenames include the same version.
6. Verify application diagnostics or UI display the same version.
7. Publish desktop update artifacts to MinIO when the release should be discoverable by online update.
8. Update `docs/release-version-log.md`.

## Desktop Update MinIO Publishing

Online update installers are stored in MinIO/S3-compatible object storage. The client reads a public HTTPS manifest URL, and every package URL in that manifest must point to the same published version.

Object layout:

```text
<bucket>/public/desktop-updates/<channel>/
  desktop-update-manifest.json
  desktop-update-manifest-<version>.json
  <version>/<productName>-<version>-darwin-arm64.pkg
  <version>/<productName>-<version>-darwin-x64.pkg
  <version>/<productName>-<version>-win-x64.msi
```

Use the repository script:

```bash
npm run publish:desktop-update:minio -- --dry-run
npm run publish:desktop-update:minio
```

Required environment is supplied by `.env.local` or the process environment:

```text
KT4_DESKTOP_UPDATE_S3_ENDPOINT
KT4_DESKTOP_UPDATE_S3_REGION
KT4_DESKTOP_UPDATE_S3_BUCKET
KT4_DESKTOP_UPDATE_S3_PREFIX
KT4_DESKTOP_UPDATE_S3_FORCE_PATH_STYLE
KT4_DESKTOP_UPDATE_PUBLIC_BASE_URL
KT4_DESKTOP_UPDATE_S3_ACCESS_KEY_ID
KT4_DESKTOP_UPDATE_S3_SECRET_ACCESS_KEY
KT4_DESKTOP_UPDATE_MANIFEST_URL
KT4_DESKTOP_UPDATE_RELEASE_NOTES
KT4_DESKTOP_UPDATE_RELEASE_NOTES_FILE
KT4_DESKTOP_PACKAGE_RELEASE
```

`KT4_DESKTOP_UPDATE_MANIFEST_URL` is a runtime client setting. The desktop packaging scripts inject `KT4_DESKTOP_UPDATE_CHANNEL` and `KT4_DESKTOP_UPDATE_MANIFEST_URL` into the packaged `.env.defaults` file for pkg/msi releases. Set `KT4_DESKTOP_PACKAGE_RELEASE=1` for formal release packaging so missing update manifest configuration or release notes fail the build. Publishing credentials are release-only settings and must never be committed. Release notes must describe user-visible changes and can be provided inline or through `--release-notes-file`.

## Installer Rules

- macOS pkg and Windows msi metadata must use numeric `MAJOR.MINOR.PATCH`.
- Prerelease labels may be recorded in release notes or tags, but not in installer product metadata.
- Installer artifact names must not contain real domains, customer names, account names, secrets, or local absolute paths.

## Guardrails

- Do not edit storage schema versions, plugin API versions, or protocol versions as part of release versioning.
- Do not commit `.env.local`, local logs, real domains, customer names, account names, tokens, secrets, passwords, access keys, or local absolute paths.
