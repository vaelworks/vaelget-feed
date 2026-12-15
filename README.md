# vaelget-feed

Official curated package feed for [Vaelget](https://github.com/neotales/vaelget) (`vget`), shipping 31 cross-platform runtimes and developer CLIs using verified prebuilt upstream binaries and archives.

- **Feed URL:** `https://raw.githubusercontent.com/neotales/vaelget-feed/dev/feed`
- **macOS zero-Xcode-CLT guarantee:** Every package uses official prebuilt upstream binaries or archives (`kind = "external"`), with verified SHA-256 checksums before extraction. Zero source builds, zero Homebrew, and zero Xcode Command Line Tools are required on macOS.

## Trust Configuration

Configure Vaelget (`config.toml`) to require signed feed snapshots using the repository Ed25519 public key (`vaelget-feed.pub`, added when signing is enabled):

```toml
[[registries]]
name = "vaelget-feed"
location = "https://raw.githubusercontent.com/neotales/vaelget-feed/dev/feed"

[trust]
require_signed_feeds = true
trusted_feed_keys = [
  "vaelget-ed25519:<public-key-from-vaelget-feed.pub>",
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
for m in packages/*/vpkg.ts; do vget validate "$m"; done
vget registry verify ./feed

# Sandbox install smoke test (does not touch host directories)
vget --root /tmp/vaelget-smoke --registry ./feed install ripgrep
/tmp/vaelget-smoke/bin/rg --version
```
