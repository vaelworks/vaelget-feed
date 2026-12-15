# vaelget-feed

Official curated package feed for [Vaelget](https://github.com/neotales/vaelget) (`vget`), shipping 31 cross-platform runtimes and developer CLIs using verified prebuilt upstream binaries and archives. Package configs (`packages/<shard>/<id>/vpkg.vts`) are concise matrix-generated definitions backed by append-only release histories (`packages/<shard>/<id>/versions.ts`). The flat feed stores indexed Tier-3 payloads at `feed/packages/<shard>/<id>/vpkg.<version>.json`. Shards use a 27-bucket rule: leading letters `a`-`z` map to the same letter, while leading digits `0`-`9` and any non-letter map to `0` (for example `jq` -> `j`, `7zip` -> `0`, `0x` -> `0`, `1password` -> `0`); shard folders are created on demand.

- **Feed URL:** `https://raw.githubusercontent.com/neotales/vaelget-feed/dev/feed`
- **macOS zero-Xcode-CLT guarantee:** Every package uses official prebuilt upstream binaries or archives (`kind = "external"`), with verified SHA-256 checksums before extraction. Zero source builds, zero Homebrew, and zero Xcode Command Line Tools are required on macOS.

## Trust Configuration

Configure Vaelget (`config.toml`) to require signed feed snapshots using the repository Ed25519 public key (`vaelget-feed.pub`):

```toml
[[registries]]
name = "vaelget-feed"
location = "https://raw.githubusercontent.com/neotales/vaelget-feed/dev/feed"

[trust]
require_signed_feeds = true
trusted_feed_keys = [
  "vaelget-ed25519:82W3q2unD2L8tZpy7PZJRL5zIb3GyCMfxifLOqQnlxo=",
]
# External upstream packages authenticate every [[sources]].sha256 through
# the signed feed itself; leave require_signatures = false unless requiring
# per-package .vpkg.sig sidecars.
require_signatures = false
```

## Package Catalog (31 Packages)

### Runtimes (8)

| Package | Upstream | Layout & Env | Targets |
|---|---|---|---|
| `go` | `go.dev/dl/?mode=json` | `app/` (`GOROOT`, `app/bin` on `PATH`, `go`/`gofmt` shims) | Linux x64/arm64, macOS x64/arm64, Windows x64/arm64 |
| `node` | `nodejs.org/dist/index.json` | `app/` with relative symlinks (`node`, `npm`, `npx` shims) | Linux x64/arm64, macOS x64/arm64, Windows x64/arm64 |
| `bun` | `oven-sh/bun` | `bin` (`bun`) | Linux x64/arm64 (gnu+musl), macOS x64/arm64, Windows x64/arm64 |
| `deno` | `denoland/deno` | `bin` (`deno`) | Linux x64/arm64, macOS x64/arm64, Windows x64/arm64 |
| `zig` | `ziglang.org/download/index.json` | `app/` (`app` on `PATH`, `zig` shim) | Linux x64/arm64, macOS x64/arm64, Windows x64/arm64 |
| `uv` | `astral-sh/uv` | `bin` (`uv`, `uvx`, plus `uvw.exe` on Windows) | Linux x64/arm64 (gnu+musl), macOS x64/arm64, Windows x64/arm64 |
| `temurin` | Adoptium Temurin JDK 21 LTS | `app/` (`JAVA_HOME`, `java`/`javac`/`jar`/`jshell` shims) | Linux x64/arm64, macOS x64/arm64, Windows x64 (Windows arm64 omitted whenever upstream lags the anchor patch release) |
| `dotnet` | .NET 10 SDK (LTS) | `app/` (`DOTNET_ROOT`, `dotnet` shim) | Linux x64/arm64 (gnu+musl), macOS x64/arm64, Windows x64/arm64 |

Note: Temurin Windows arm64 is omitted whenever upstream lags the anchor patch release, rather than mixing an older JDK patch under the advertised package version.

### Cross-Platform Developer CLIs (23)

| Package | Repository | Notes |
|---|---|---|
| `ripgrep` | `BurntSushi/ripgrep` | All 6 targets (`rg`) |
| `fd` | `sharkdp/fd` | All 6 targets (`fd`) |
| `bat` | `sharkdp/bat` | All 6 targets (`bat`) |
| `jq` | `jqlang/jq` | All 6 targets (`jq`, raw binary) |
| `yq` | `mikefarah/yq` | All 6 targets (`yq`, raw binary, column-19 SHA-256) |
| `fzf` | `junegunn/fzf` | All 6 targets (`fzf`) |
| `delta` | `dandavison/delta` | Linux x64 (gnu+musl), Linux arm64, macOS arm64, Windows x64 (upstream omits macOS x64 and Windows arm64) |
| `zoxide` | `ajeetdsouza/zoxide` | All 6 targets (`zoxide`) |
| `starship` | `starship/starship` | All 6 targets (Linux x64 gnu+musl, Linux arm64 musl) |
| `just` | `casey/just` | All 6 targets (`just`) |
| `hyperfine` | `sharkdp/hyperfine` | All 6 targets (`hyperfine`) |
| `gh` | `cli/cli` | All 6 targets (`gh`) |
| `shellcheck` | `koalaman/shellcheck` | Linux x64/arm64, macOS x64/arm64, Windows x64 (upstream omits Windows arm64) |
| `shfmt` | `mvdan/sh` | Linux x64/arm64, macOS x64/arm64, Windows x64 (raw binary; upstream omits Windows arm64) |
| `age` | `FiloSottile/age` | All 6 targets (`age`, `age-keygen`) |
| `sops` | `getsops/sops` | All 6 targets (`sops`, raw binary) |
| `watchexec` | `watchexec/watchexec` | All 6 targets (Linux gnu+musl) |
| `typos` | `crate-ci/typos` | All 6 targets (`typos`) |
| `scc` | `boyter/scc` | All 6 targets (`scc`; active prebuilt replacement for asset-less `tokei`) |
| `lazygit` | `jesseduffield/lazygit` | All 6 targets (`lazygit`) |
| `git-cliff` | `orhun/git-cliff` | All 6 targets (Linux gnu+musl) |
| `caddy` | `caddyserver/caddy` | All 6 targets (`caddy`) |
| `eza` | `eza-community/eza` | Linux x64 (gnu+musl), Linux arm64, Windows x64 (upstream omits macOS and Windows arm64) |

## Local Testing

```bash
# Run cross-runtime parser tests and workflow pin checks
vjs test eng/feed-lib.test.ts
vjs eng/check-action-pins.vts

# Validate all 31 package manifests and verify the local feed
for m in packages/*/*/vpkg.vts; do vget validate "$m"; done
vget registry verify ./feed

# Sandbox install smoke test (does not touch host directories)
vget --root /tmp/vaelget-smoke --registry ./feed install ripgrep
/tmp/vaelget-smoke/bin/rg --version
```


## Release History, Latest Pinning, and Per-Tool Updates

Each package stores its full append-only version history in `packages/<shard>/<id>/versions.ts` (`latest`, optional explicit `latestPin`, and per-version `tag`, `releasedAt`, and canonical ordered `sources`). `packages/<shard>/<id>/vpkg.vts` imports that history and expands every release through `defineExternalReleases` + `sourceMatrix`, so adding a version never rewrites older entries. Shard folders follow the 27-bucket rule: leading `a`-`z` letters map to themselves, while leading digits `0`-`9` and any non-letter map to `0`; folders are created on demand.

`eng/update-feed.vts` supports targeted maintenance via CLI flags (which override the matching environment variables) or environment variables:

- `--pkg <id>[,<id>...]` / `PKG_FILTER` — pull upstream updates only for the listed package IDs.
- `--set-latest <id>=<ver>` / `SET_LATEST` — pin catalog `latest` for one or more packages to an already-tracked version (emits `latestPin` in `versions.ts`).
- `--clear-latest-pin <id>[,<id>...]` / `CLEAR_LATEST_PIN` — unpin `latest` so it returns to the highest tracked SemVer.
- `--no-pull` / `NO_PULL=true` — skip upstream network fetches (useful with pin changes or a local re-index).
- `--rebuild-feed` / `REBUILD_FEED=true` — before indexing, remove `feed/packages`, `feed/index`, `feed/catalog.ndjson.zst`, and `feed/feed.json.sig` while preserving `feed/feed.json`, so the 27-bucket `feed/packages/<shard>/<id>/vpkg.<version>.json` layout is rebuilt cleanly and re-signed with a strictly increasing `snapshot_version`.

The `update-feed` workflow forwards `package`, `set_latest`, `clear_latest_pin`, `no_pull`, `rebuild_feed` (`REBUILD_FEED`), `dry_run`, `force_resign`, and `log_level` dispatch inputs. When `open_pr=true` (and `dry_run` is false) it pushes a `feed/update-<run-id>[-<package>]` branch and opens a pull request with `gh`; otherwise it pushes directly to the branch as before.
