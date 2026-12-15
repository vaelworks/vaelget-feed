import test from "node:test";
import assert from "node:assert/strict";
import { tmpdir as osTmpdir } from "node:os";

import {
  assertHttpsUrl,
  compareSemver,
  decideFeedSigning,
  normalizeLogLevel,
  normalizeSemver,
  parseDotnetReleasesIndexJson,
  parseDotnetReleasesJson,
  parseGithubDigest,
  parseGithubDigestStrict,
  parseGoReleasesJson,
  parseNodeIndexJson,
  parseSha512Sums,
  parseShasums256,
  parseSingleDigest,
  parseTemurinAssetsJson,
  parseYqChecksums,
  parseZigIndexJson,
  renderUpstreamTs,
  resolveTmpRoot,
  selectChecksumProvenance,
} from "./feed-lib.ts";

// Unit tests below are the permitted critical parser/checksum unit-test case:
// pure parsers and pure fail-closed policy decisions in feed-lib.ts that an
// integration run (network plus vget) cannot assert exactly or cheaply.

test("normalizeSemver: strips supported upstream prefixes and pads 2-part Go versions", () => {
  assert.equal(normalizeSemver("v10.5.2"), "10.5.2");
  assert.equal(normalizeSemver("jq-1.8.2"), "1.8.2");
  assert.equal(normalizeSemver("bun-v1.4.5"), "1.4.5");
  assert.equal(normalizeSemver("go1.27.5"), "1.27.5");
  assert.equal(normalizeSemver("go1.27"), "1.27.0");
  assert.equal(normalizeSemver("21.0.13+100000002.0.LTS"), "21.0.13+100000002.0.LTS");
  assert.throws(() => normalizeSemver("not-a-version"));
});

test("compareSemver: orders core and prerelease versions", () => {
  assert.ok(compareSemver("0.17.1", "0.17.0") > 0);
  assert.ok(compareSemver("1.0.0", "1.0.0-rc.1") > 0);
  assert.equal(compareSemver("2.14.2", "2.14.2"), 0);
});

test("parseShasums256 and parseSha512Sums: parse standard checksum manifests", () => {
  const shaA = "a".repeat(64);
  const shaB = "b".repeat(64);
  const parsed256 = parseShasums256(
    `${shaA.toUpperCase()}  ./fzf_0.76.0_linux_amd64.tar.gz\n${shaB} *fzf_0.76.0_windows_amd64.zip\n`,
  );
  assert.equal(parsed256["fzf_0.76.0_linux_amd64.tar.gz"], shaA);
  assert.equal(parsed256["fzf_0.76.0_windows_amd64.zip"], shaB);

  const sha512 = "c".repeat(128);
  const parsed512 = parseSha512Sums(`${sha512}  caddy_2.11.9_linux_amd64.tar.gz\n`);
  assert.equal(parsed512["caddy_2.11.9_linux_amd64.tar.gz"], sha512);
});

test("parseSingleDigest and parseGithubDigest: handle raw hex, named files, Get-FileHash, and sha256 prefix", () => {
  const hex = "d".repeat(64);
  assert.equal(parseSingleDigest(`${hex}\n`, 64), hex);
  assert.equal(parseSingleDigest(`${hex}  ripgrep-16.0.0.tar.gz\n`, 64), hex);
  assert.equal(
    parseSingleDigest(
      `\r\nAlgorithm : SHA256\r\nHash      : ${hex.toUpperCase()}\r\nPath      : C:\\a\\deno.zip\r\n`,
      64,
    ),
    hex,
  );
  assert.equal(parseSingleDigest(`SHA256 (foo.tar.gz) = ${hex}\n`, 64), hex);
  assert.equal(
    parseSingleDigest(
      `SHA256 hash of ripgrep.zip:\r\n${hex}\r\nCertUtil: -hashfile command completed successfully.\r\n`,
      64,
    ),
    hex,
  );
  assert.equal(parseGithubDigest(`sha256:${hex.toUpperCase()}`), hex);
  assert.equal(parseGithubDigest("sha512:abcd"), null);
});

test("parseYqChecksums: extracts SHA-256 from column 19 and respects checksums_hashes_order", () => {
  const sha = "e".repeat(64);
  const cols = Array.from({ length: 32 }, (_, idx) => `col${idx + 1}`);
  cols[0] = "yq_linux_amd64";
  cols[18] = sha.toUpperCase();
  const order = Array.from({ length: 32 }, (_, idx) => (idx === 17 ? "SHA-256" : `ALG${idx}`)).join(
    "\n",
  );
  const parsed = parseYqChecksums(`${cols.join(" ")}\n`, order);
  assert.equal(parsed["yq_linux_amd64"], sha);
  assert.equal(parseYqChecksums(`${cols.join(" ")}\n`)["yq_linux_amd64"], sha);
});

test("parseGoReleasesJson: selects first stable release and maps all 6 archive targets", () => {
  const hex = "1".repeat(64);
  const sample = JSON.stringify([
    {
      version: "go1.28rc1",
      stable: false,
      files: [{ filename: "go1.28rc1.linux-amd64.tar.gz", os: "linux", arch: "amd64", sha256: hex, kind: "archive" }],
    },
    {
      version: "go1.27.5",
      stable: true,
      files: [
        { filename: "go1.27.5.linux-amd64.tar.gz", os: "linux", arch: "amd64", sha256: hex, kind: "archive" },
        { filename: "go1.27.5.windows-amd64.zip", os: "windows", arch: "amd64", sha256: hex, kind: "archive" },
        { filename: "go1.27.5.windows-amd64.msi", os: "windows", arch: "amd64", sha256: hex, kind: "installer" },
      ],
    },
  ]);
  const res = parseGoReleasesJson(sample);
  assert.equal(res.version, "1.27.5");
  assert.equal(res.tag, "go1.27.5");
  assert.equal(res.targets["linux-x86_64"]?.url, "https://go.dev/dl/go1.27.5.linux-amd64.tar.gz");
  assert.equal(res.targets["windows-x86_64"]?.asset, "go1.27.5.windows-amd64.zip");
});

test("parseNodeIndexJson: selects latest LTS entry", () => {
  const sample = JSON.stringify([
    { version: "v27.1.0", lts: false },
    { version: "v26.15.0", lts: "Krypton" },
  ]);
  const res = parseNodeIndexJson(sample);
  assert.equal(res.version, "26.15.0");
  assert.equal(res.tag, "v26.15.0");
  assert.equal(res.shasumsUrl, "https://nodejs.org/dist/v26.15.0/SHASUMS256.txt");
});

test("parseZigIndexJson: skips master and selects highest stable version", () => {
  const hex = "2".repeat(64);
  const sample = JSON.stringify({
    master: { "x86_64-linux": { tarball: "https://ziglang.org/builds/master.tar.xz", shasum: hex } },
    "0.17.0": { "x86_64-linux": { tarball: "https://ziglang.org/download/0.17.0/zig-x86_64-linux-0.17.0.tar.xz", shasum: hex } },
    "0.17.1": { "x86_64-linux": { tarball: "https://ziglang.org/download/0.17.1/zig-x86_64-linux-0.17.1.tar.xz", shasum: hex } },
  });
  const res = parseZigIndexJson(sample);
  assert.equal(res.version, "0.17.1");
  assert.equal(res.targets["linux-x86_64"]?.asset, "zig-x86_64-linux-0.17.1.tar.xz");
});

test("parseTemurinAssetsJson: filters to jdk images and uses version.semver", () => {
  const hex = "3".repeat(64);
  const sample = JSON.stringify([
    {
      release_name: "jdk-21.0.13.1+2",
      version: { semver: "21.0.13+100000002.0.LTS" },
      binary: {
        architecture: "x64",
        os: "linux",
        image_type: "jre",
        package: { checksum: hex, link: "https://example.invalid/jre.tar.gz", name: "jre.tar.gz" },
      },
    },
    {
      release_name: "jdk-21.0.13.1+2",
      version: { semver: "21.0.13+100000002.0.LTS" },
      binary: {
        architecture: "x64",
        os: "linux",
        image_type: "jdk",
        package: { checksum: hex, link: "https://example.invalid/jdk.tar.gz", name: "jdk.tar.gz" },
      },
    },
  ]);
  const res = parseTemurinAssetsJson(sample);
  assert.equal(res.version, "21.0.13+100000002.0.LTS");
  assert.equal(res.targets["linux-x86_64"]?.asset, "jdk.tar.gz");
});

test("parseDotnetReleasesIndexJson and parseDotnetReleasesJson: resolve 10.0 SDK archives and SHA-512", () => {
  const sha512 = "4".repeat(128);
  const indexJson = JSON.stringify({
    "releases-index": [
      { "channel-version": "10.0", "releases.json": "https://example.invalid/10.0/releases.json" },
    ],
  });
  assert.equal(parseDotnetReleasesIndexJson(indexJson, "10.0"), "https://example.invalid/10.0/releases.json");

  const releasesJson = JSON.stringify({
    "latest-sdk": "10.0.405",
    releases: [
      {
        sdks: [
          {
            version: "10.0.405",
            files: [
              { name: "dotnet-sdk-10.0.405-linux-x64.tar.gz", rid: "linux-x64", url: "https://example.invalid/gnu.tar.gz", hash: sha512 },
              { name: "dotnet-sdk-10.0.405-linux-musl-x64.tar.gz", rid: "linux-musl-x64", url: "https://example.invalid/musl.tar.gz", hash: sha512 },
              { name: "dotnet-sdk-10.0.405-win-x64.exe", rid: "win-x64", url: "https://example.invalid/win.exe", hash: sha512 },
              { name: "dotnet-sdk-10.0.405-win-x64.zip", rid: "win-x64", url: "https://example.invalid/win.zip", hash: sha512 },
            ],
          },
        ],
      },
    ],
  });
  const res = parseDotnetReleasesJson(releasesJson);
  assert.equal(res.version, "10.0.405");
  assert.equal(res.targets["linux-x86_64-gnu"]?.sha512, sha512);
  assert.equal(res.targets["linux-x86_64-musl"]?.asset, "dotnet-sdk-10.0.405-linux-musl-x64.tar.gz");
  assert.equal(res.targets["windows-x86_64"]?.asset, "dotnet-sdk-10.0.405-win-x64.zip");
});

test("parseTemurinAssetsJson: omits lagging-release platform instead of mixing releases", () => {
  const hex = "5".repeat(64);
  const mk = (release: string, semver: string, os: string, arch: string, name: string) => ({
    release_name: release,
    version: { semver },
    binary: {
      architecture: arch,
      os,
      image_type: "jdk",
      package: { checksum: hex, link: `https://example.invalid/${name}`, name },
    },
  });
  const sample = JSON.stringify([
    mk("jdk-21.0.13.1+2", "21.0.13+100000002.0.LTS", "linux", "x64", "linux.tar.gz"),
    mk("jdk-21.0.13.1+2", "21.0.13+100000002.0.LTS", "windows", "x64", "win.zip"),
    mk("jdk-21.0.12.1+1", "21.0.12+100000001.0.LTS", "windows", "aarch64", "win-arm.zip"),
  ]);
  const res = parseTemurinAssetsJson(sample);
  assert.equal(res.tag, "jdk-21.0.13.1+2");
  assert.ok(res.targets["windows-x86_64"]);
  assert.equal(res.targets["windows-aarch64"], undefined);
});

test("HTTPS guard: Zig, Temurin, and Dotnet parsers reject non-HTTPS URLs", () => {
  const hex = "6".repeat(64);
  assert.throws(() =>
    parseZigIndexJson(JSON.stringify({
      "0.17.1": { "x86_64-linux": { tarball: "http://ziglang.org/zig.tar.xz", shasum: hex } },
    })),
  );
  assert.throws(() =>
    parseTemurinAssetsJson(JSON.stringify([{
      release_name: "jdk-21.0.13.1+2",
      version: { semver: "21.0.13+100000002.0.LTS" },
      binary: { architecture: "x64", os: "linux", image_type: "jdk", package: { checksum: hex, link: "http://example.invalid/jdk.tar.gz", name: "jdk.tar.gz" } },
    }])),
  );
  assert.throws(() =>
    parseDotnetReleasesIndexJson(JSON.stringify({
      "releases-index": [
        { "channel-version": "10.0", "releases.json": "http://example.invalid/10.0/releases.json" },
      ],
    }), "10.0"),
  );
  assert.throws(() =>
    parseDotnetReleasesJson(JSON.stringify({
      "latest-sdk": "10.0.405",
      releases: [
        {
          sdks: [
            {
              version: "10.0.405",
              files: [
                { name: "dotnet-sdk-10.0.405-linux-x64.tar.gz", rid: "linux-x64", url: "http://example.invalid/gnu.tar.gz", hash: hex.repeat(2) },
              ],
            },
          ],
        },
      ],
    })),
  );
  assert.throws(() => assertHttpsUrl("http://example.invalid/x", "test URL"));
  assert.equal(assertHttpsUrl("https://example.invalid/x"), "https://example.invalid/x");
});

test("selectChecksumProvenance: fail-closed tiers, mismatch, and malformed digest", () => {
  const sha = "a".repeat(64);
  const other = "b".repeat(64);
  const sha512 = "c".repeat(128);
  // Tier 1: upstream + matching GitHub digest.
  assert.equal(selectChecksumProvenance({ upstreamSha256: sha, githubDigest: `sha256:${sha}` }).provenance, "upstream-sha256-file");
  // Tier 2: upstream SHA-512 only (verified over HTTPS by caller).
  const tier2 = selectChecksumProvenance({ upstreamSha512: sha512, githubDigest: `sha256:${sha}` });
  assert.equal(tier2.provenance, "upstream-sha512-verified-https-sha256");
  assert.equal(tier2.sha512, sha512);
  // Tier 3: GitHub digest only.
  const tier3 = selectChecksumProvenance({ githubDigest: `sha256:${sha}` });
  assert.equal(tier3.provenance, "github-asset-digest-verified");
  assert.equal(tier3.sha256, sha);
  // Mismatch and malformed digest fail closed.
  assert.throws(() => selectChecksumProvenance({ upstreamSha256: sha, githubDigest: `sha256:${other}` }));
  assert.throws(() => selectChecksumProvenance({ upstreamSha256: sha, githubDigest: "sha512:abcd" }));
  assert.throws(() => selectChecksumProvenance({ githubDigest: "sha256:nothex" }));
  // Missing both fails closed unless explicitly allowed.
  assert.throws(() => selectChecksumProvenance({}));
  assert.equal(selectChecksumProvenance({ allowUnverifiedHttpsFallback: true }).provenance, "https-computed");
  assert.equal(parseGithubDigestStrict(null), null);
  assert.equal(parseGithubDigestStrict(""), null);
  assert.throws(() => parseGithubDigestStrict("sha256:xyz"));
});

test("decideFeedSigning: fail-closed signing and pubkey verification policy", () => {
  const base = { needsSign: false, forceResign: false, requireFeedSig: false, hasSigningKey: false, hasPubkey: false, hasSig: false };
  // No pubkey, nothing required: plain unsigned verify, no throw.
  assert.deepEqual(decideFeedSigning(base), { shouldSign: false, shouldRequireSig: false, verifyWithPubkey: false });
  // FORCE_RESIGN or REQUIRE_FEED_SIG without a key fails closed.
  assert.throws(() => decideFeedSigning({ ...base, forceResign: true, needsSign: true }));
  assert.throws(() => decideFeedSigning({ ...base, requireFeedSig: true }));
  // REQUIRE_FEED_SIG with a key but no pubkey fails closed.
  assert.throws(() => decideFeedSigning({ ...base, requireFeedSig: true, hasSigningKey: true }));
  // Pubkey present but signature missing: verification must require the sig.
  const withPub = decideFeedSigning({ ...base, hasPubkey: true, hasSig: false, hasSigningKey: true, needsSign: true });
  assert.equal(withPub.shouldRequireSig, true);
  assert.equal(withPub.verifyWithPubkey, true);
  assert.equal(withPub.shouldSign, true);
  // Pubkey present, signing needed, no key: fail closed.
  assert.throws(() => decideFeedSigning({ ...base, hasPubkey: true, needsSign: true }));
  // Needs signing, no key, no pubkey (unsigned bootstrap gap): fail closed
  // unless allowUnsigned is explicitly true.
  assert.throws(() =>
    decideFeedSigning({ needsSign: true, forceResign: false, requireFeedSig: false, hasSigningKey: false, hasPubkey: false, hasSig: false, allowUnsigned: false }),
  );
  assert.deepEqual(
    decideFeedSigning({ needsSign: true, forceResign: false, requireFeedSig: false, hasSigningKey: false, hasPubkey: false, hasSig: false, allowUnsigned: true }),
    { shouldSign: false, shouldRequireSig: false, verifyWithPubkey: false },
  );
});

test("normalizeLogLevel and resolveTmpRoot: workflow/env policy helpers", () => {
  assert.equal(normalizeLogLevel(undefined), "normal");
  assert.equal(normalizeLogLevel(""), "normal");
  assert.equal(normalizeLogLevel("VERBOSE"), "verbose");
  assert.equal(normalizeLogLevel("trace"), "trace");
  assert.throws(() => normalizeLogLevel("loud"));
  // RUNNER_DEBUG=1 upgrades normal -> verbose, never downgrades trace.
  assert.equal(normalizeLogLevel(undefined, "1"), "verbose");
  assert.equal(normalizeLogLevel("normal", "1"), "verbose");
  assert.equal(normalizeLogLevel("normal", "0"), "normal");
  assert.equal(normalizeLogLevel("trace", "1"), "trace");
  assert.equal(resolveTmpRoot("/custom/tmp"), "/custom/tmp");
  assert.equal(resolveTmpRoot(""), osTmpdir());
  assert.equal(resolveTmpRoot(null), osTmpdir());
});

test("renderUpstreamTs: emits deterministic sorted upstream module", () => {
  const rendered = renderUpstreamTs({
    version: "1.0.0",
    tag: "v1.0.0",
    updatedAt: "2026-12-15T16:00:00Z",
    sources: {
      "windows-x86_64": { asset: "tool-win.zip", sha256: "b".repeat(64), provenance: "upstream-sha256-file" },
      "linux-x86_64": { asset: "tool-linux.tar.gz", sha256: "a".repeat(64), provenance: "upstream-sha256-file" },
    },
  });
  assert.ok(rendered.indexOf('"linux-x86_64"') < rendered.indexOf('"windows-x86_64"'));
  assert.ok(rendered.includes("export const UPSTREAM = {"));
  assert.ok(rendered.includes("} as const;"));
});
