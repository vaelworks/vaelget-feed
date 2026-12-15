# Engineering Automation (`eng/`)

Scripts, pure parsers, and bootstrap pins for `neotales/vaelget-feed`.

## Files

- `bootstrap/versions.json`: Pinned SHA-256 checksums for `vaeljs` (`vjs`) and the pinned `neotales/vaelget` source commit for building `vget` in CI.
- `lib/yaml12.vts`: Restricted YAML 1.2 parser used by the workflow pin checker.
- `check-action-pins.vts`: Fail-closed GitHub Actions validator verifying every third-party `uses:` reference is pinned to a 40-char lowercase hex commit SHA with a version comment, and checking workflow expressions.
- `feed-lib.ts`: Pure TypeScript parsers (Go JSON, Node `index.json` / `SHASUMS256.txt`, Zig `index.json`, Adoptium Temurin API, .NET `releases.json`, `yq` column-19 checksums, SemVer normalization, `upstream.ts` codegen) with zero `vael:*` imports so tests run cleanly across `vjs`, `bun`, and `deno`.
- `feed-lib.test.ts`: Cross-runtime unit tests using `node:test` and `node:assert/strict`.
- `update-feed.vts`: Twice-daily VaelJS automation script that queries upstream APIs/releases for all 31 packages, verifies SHA-256 / SHA-512 checksums per the three-tier provenance policy, writes `packages/<id>/upstream.ts`, validates every `packages/<id>/vpkg.ts` with `vget validate`, indexes `./feed`, signs `feed.json` when needed, and runs `vget registry verify`.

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
```

Optional environment variables for `eng/update-feed.vts`:

- `PKG_FILTER`: Update only one package ID (e.g., `PKG_FILTER=ripgrep`).
- `VGET_BIN`: Path to the `vget` executable (defaults to `vget` on `PATH`).
- `FEED_BASE_URL`: Base URL written into `feed/feed.json` (defaults to `https://raw.githubusercontent.com/neotales/vaelget-feed/dev/feed`).
- `VAELGET_FEED_SIGNING_KEY`: Ed25519 private key PEM used to sign `feed/feed.json` when new versions are indexed, TTL is under 7 days, or `FORCE_RESIGN=true`.
- `FORCE_RESIGN`: Set to `"true"` to force re-signing `feed.json`.
- `REQUIRE_FEED_SIG`: Set to `"true"` to fail closed if `feed.json.sig` is missing or cannot be verified against `./vaelget-feed.pub`. When `FORCE_RESIGN=true` or `REQUIRE_FEED_SIG=true` and `VAELGET_FEED_SIGNING_KEY` is missing, the script throws. Whenever `./vaelget-feed.pub` exists, verification always passes `--pubkey ./vaelget-feed.pub --require-sig`.
- `FORCE_REFRESH`: Set to `"true"` to bypass reuse of previously verified upstream entries and force re-verification.
- `TMPDIR`: Directory for download probes and the ephemeral `0o600` signing key file. Random suffixes are appended; falls back to `/tmp` when unset.
- `LOG_LEVEL`: Set to `normal`, `verbose`, or `trace` (default `normal`) to control diagnostics from `eng/update-feed.vts`.
- `ALLOW_UNVERIFIED_HTTPS_FALLBACK`: Set to `"1"` to explicitly allow the `https-computed` checksum fallback when neither an upstream checksum nor a valid GitHub `asset.digest` exists. Unset (default), the script fails closed in that case.
