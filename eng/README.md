# Engineering Automation (`eng/`)

Scripts, pure parsers, and bootstrap pins for `neotales/vaelget-feed`.

## Files

- `bootstrap/versions.json`: Pinned SHA-256 checksums for `vaeljs` (`vjs`) and the pinned `neotales/vaelget` source commit for building `vget` in CI.
- `lib/yaml12.vts`: Restricted YAML 1.2 parser used by the workflow pin checker.
- `check-action-pins.vts`: Fail-closed GitHub Actions validator verifying every third-party `uses:` reference is pinned to a 40-char lowercase hex commit SHA with a version comment, and checking workflow expressions.
- `feed-lib.ts`: Pure TypeScript parsers (Go JSON, Node `index.json` / `SHASUMS256.txt`, Zig `index.json`, Adoptium Temurin API, .NET `releases.json`, `yq` column-19 checksums, SemVer normalization), sharded package path helpers (`packageShard`, `packageDirRel`), canonical target key ordering (`sortTargetKeys`), append-only release-history merging and latest pinning (`mergeReleaseHistory`, `applyLatestPin`, `clearLatestPin`, `parsePackageFilterList`, `parseSetLatestSpecs`), and `versions.ts` codegen (`renderVersionsTs`) with zero `vael:*` imports so tests run cleanly across `vjs`, `bun`, and `deno`.
- `feed-lib.test.ts`: Cross-runtime unit tests using `node:test` and `node:assert/strict`.
- `update-feed.vts`: Twice-daily VaelJS automation script that queries upstream APIs/releases for all 31 packages (or a `--pkg` / `PKG_FILTER` subset), verifies SHA-256 / SHA-512 checksums per the three-tier provenance policy, merges incoming releases into append-only `packages/<shard>/<id>/versions.ts` (27-bucket shard: leading `a`-`z` letters map to themselves, leading digits `0`-`9` and non-letters map to `0`), supports `--set-latest` / `--clear-latest-pin` / `--no-pull` / `--rebuild-feed`, validates every matrix-generated `packages/<shard>/<id>/vpkg.vts` with `vget validate` while fail-closing on misplaced manifests or wrong shard folders, indexes the feed (`feed/packages/<shard>/<id>/vpkg.<version>.json` plus `feed/index` and `feed/catalog.ndjson.zst`; `--rebuild-feed` / `REBUILD_FEED=true` removes those derived paths while preserving `feed/feed.json` for monotonic `snapshot_version`), signs `feed.json` when packages or `latest_updated` change (or TTL/force requires it), and runs `vget registry verify`.

## Running Locally

```bash
# 1. Cross-runtime parser tests
vjs test eng/feed-lib.test.ts
bun test ./eng/feed-lib.test.ts
deno test --no-check --allow-read --allow-write --allow-env eng/feed-lib.test.ts

# 2. Action pin check
vjs eng/check-action-pins.vts

# 3. Refresh upstream checksums, validate manifests, and rebuild ./feed
GITHUB_TOKEN="$(gh auth token)" VGET_BIN=/path/to/vget vjs eng/update-feed.vts

# Pull only selected tools
VGET_BIN=/path/to/vget vjs eng/update-feed.vts --pkg jq,yq

# Pin latest to an already-tracked version without network fetches, then unpin
VGET_BIN=/path/to/vget vjs eng/update-feed.vts --set-latest jq=1.8.1 --no-pull
VGET_BIN=/path/to/vget vjs eng/update-feed.vts --clear-latest-pin jq --no-pull

# Rebuild the feed/packages/<shard>/<id>/vpkg.<version>.json layout cleanly while
# preserving feed/feed.json (strictly increasing snapshot_version)
VGET_BIN=/path/to/vget vjs eng/update-feed.vts --no-pull --rebuild-feed
```

CLI flags (`--pkg`, `--set-latest`, `--clear-latest-pin`, `--no-pull`, `--rebuild-feed`) override their matching environment variables. The `update-feed` workflow exposes the same controls as `workflow_dispatch` inputs (`package`, `set_latest`, `clear_latest_pin`, `no_pull`, `rebuild_feed` / `REBUILD_FEED`) and can open a PR (`open_pr=true`) instead of pushing directly.

Optional environment variables for `eng/update-feed.vts`:

- `PKG_FILTER`: Update only the specified comma-separated (or single) package ID(s) (e.g., `PKG_FILTER=ripgrep,jq`).
- `SET_LATEST`: Comma-separated `id=version` specs pinning `latest` to an already-tracked version (writes `latestPin` to `versions.ts`).
- `CLEAR_LATEST_PIN`: Comma-separated package IDs whose `latestPin` should be cleared so `latest` returns to the highest tracked SemVer.
- `NO_PULL`: Set to `"true"` to skip upstream network fetches (useful with `SET_LATEST` / `CLEAR_LATEST_PIN` or a local re-index).
- `REBUILD_FEED`: Set to `"true"` to remove `feed/packages`, `feed/index`, `feed/catalog.ndjson.zst`, and `feed/feed.json.sig` before indexing while preserving `feed/feed.json` (keeps `snapshot_version` monotonic and rebuilds all 27-bucket `feed/packages/<shard>/<id>/vpkg.<version>.json` payloads).
- `FEED_DIR`: Feed directory to index/verify (defaults to `./feed`).
- `VGET_BIN`: Path to the `vget` executable (defaults to `vget` on `PATH`).
- `FEED_BASE_URL`: Base URL written into `feed/feed.json` (defaults to `https://raw.githubusercontent.com/neotales/vaelget-feed/dev/feed`).
- `VAELGET_FEED_SIGNING_KEY`: Ed25519 private key PEM used to sign `feed/feed.json` when new versions are indexed, `latest_updated` is non-empty, TTL is under 7 days, or `FORCE_RESIGN=true`.
- `FORCE_RESIGN`: Set to `"true"` to force re-signing `feed.json`.
- `REQUIRE_FEED_SIG`: Set to `"true"` to fail closed if `feed.json.sig` is missing or cannot be verified against `./vaelget-feed.pub`. When `FORCE_RESIGN=true` or `REQUIRE_FEED_SIG=true` and `VAELGET_FEED_SIGNING_KEY` is missing, the script throws. Whenever `./vaelget-feed.pub` exists, verification always passes `--pubkey ./vaelget-feed.pub --require-sig`.
- `FORCE_REFRESH`: Set to `"true"` to bypass reuse of previously verified upstream entries and force re-verification.
- `ALLOW_UNSIGNED_FEED`: Set to `"1"` only for an explicit unsigned bootstrap (no signing key/pubkey committed yet). Unset (default), the script fails closed whenever the feed needs signing but `VAELGET_FEED_SIGNING_KEY` is missing, even when `./vaelget-feed.pub` does not exist yet.
- `TMPDIR`: Parent directory for download probes and the ephemeral signing key. Each operation creates a private per-operation directory (mode `0o700`, CSPRNG name) under it and removes it in `finally`; falls back to the OS temp directory (`node:os` `tmpdir()`) when unset.
- `LOG_LEVEL`: Set to `normal`, `verbose`, or `trace` (default `normal`) to control diagnostics from `eng/update-feed.vts`. `RUNNER_DEBUG=1` (GitHub Actions step debugging) upgrades `normal` to `verbose`.
- `ALLOW_UNVERIFIED_HTTPS_FALLBACK`: Set to `"1"` to explicitly allow the `https-computed` checksum fallback when neither an upstream checksum nor a valid GitHub `asset.digest` exists. Unset (default), the script fails closed in that case.
