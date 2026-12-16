# Repository Guide

- **Default branch:** `dev` (`main` and `master` do not exist).
- **Layout:** Canonical package IDs are strictly scoped `<scope>/<name>`; recipes live under `packages/<shard>/<scope>/<name>/{vpkg.vts,versions.ts}` and indexed Tier-3 payloads under `feed/packages/<shard>/<scope>/<name>/vpkg.<version>.json`. Shards use the 27-bucket rule derived from the `<scope>`'s first character: leading `a`-`z` letters map to themselves, while leading digits `0`-`9` and non-letters map to `0` (e.g. `jqlang/jq` -> `j`, `7zip/7zip`/`0x/0x`/`1password/1password` -> `0`; shard folders are created on demand).
- **Aliases and tags:** Manifests declare validated search `tags` and proposed short `aliases`; curator-approved aliases live in `aliases.toml` (`alias = "<scope>/<name>"`, applied via `vget registry index --aliases ./aliases.toml`) and make built-in-default-feed installs such as `vget install jq` work out of the box. Engineering scripts and pure parsers live under `eng/`, and the indexed v2 flat feed lives under `feed/`.

## Verification Commands

Run these gates before committing:

```bash
vjs eng/check-action-pins.vts
vjs test eng/feed-lib.test.ts
bun test ./eng/feed-lib.test.ts
deno test --no-check --allow-read --allow-write --allow-env eng/feed-lib.test.ts
for m in packages/*/*/*/vpkg.vts; do vget validate "$m"; done
vget registry verify ./feed
```

When `vaelget-feed.pub` and `feed/feed.json.sig` are present, verify with:

```bash
vget registry verify ./feed --pubkey ./vaelget-feed.pub --require-sig
```

To rebuild derived feed payloads/index cleanly (e.g. after a sharding layout change), use `--rebuild-feed` (CLI) or `REBUILD_FEED=true` (env / `update-feed` workflow `rebuild_feed` input). It removes `feed/packages`, `feed/index`, `feed/catalog.ndjson.zst`, `feed/aliases.ndjson.zst`, `feed/tags.ndjson.zst`, and `feed/feed.json.sig` while preserving `feed/feed.json`, then re-indexes and re-signs with a strictly increasing `snapshot_version`. `.vaelget-feed.lock` and `.vaelget-feed.txn` are runtime files and must remain git-ignored.

## Security and Checksum Provenance Rules

1. **Prebuilt HTTPS artifacts only:** Never add `http://` URLs, source-build steps, Homebrew dependencies, or recipes requiring Xcode Command Line Tools on macOS.
2. **Three-tier checksum verification (`eng/update-feed.vts`):**
   - **Tier 1 (`upstream-json-sha256` / `upstream-sha256-file`):** Parse official vendor JSON SHA-256 or official SHA-256 checksum files and cross-check against GitHub `asset.digest` when both exist. Fail closed on mismatch.
   - **Tier 2 (`upstream-sha512-verified-https-sha256`):** When upstream provides SHA-512 only (`dotnet`, `caddy`, `git-cliff` Unix), stream the archive over HTTPS, verify the computed SHA-512 matches the official digest (and verify `dl.sha256` matches GitHub `asset.digest` when present), and record the verified SHA-256.
   - **Tier 3 (`github-asset-digest-verified`):** When upstream provides no checksum file, verify GitHub `asset.digest` (`sha256:...`) over a fresh HTTPS stream.
3. **Never edit `versions.ts` checksums by hand.** Always regenerate via `vjs eng/update-feed.vts`.
4. **Signing key hygiene:** Never commit private keys. `eng/update-feed.vts` writes `VAELGET_FEED_SIGNING_KEY` only to an ephemeral `0o600` temp file cleaned in `finally`. Never log `GITHUB_TOKEN` or `VAELGET_FEED_SIGNING_KEY`, and never enable `set -x` in steps with secrets.
5. **Workflow hardening:** Every third-party `uses:` in `.github/workflows/*.yml` must be pinned to a 40-char lowercase hex commit SHA with a version comment. Workflow inputs must be bound via `env:` and never interpolated directly in `run:`.

## Linux ABI Authoring Rule

- Single universal Linux build (e.g., static `musl` or `gnu`-only): **omit `abi`** so both glibc and musl `vget` builds resolve it cleanly.
- Dual `gnu` + `musl` builds in one `sources` array: set `abi: "gnu"` on the glibc source and **omit `abi`** on the `musl` fallback source.
