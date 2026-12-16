import test from "node:test";
import assert from "node:assert/strict";
import { tmpdir as osTmpdir } from "node:os";

import {
  applyLatestPin,
  assertHttpsUrl,
  clearLatestPin,
  compareSemver,
  decideFeedSigning,
  enforceMonotonicSnapshotVersion,
  mergeReleaseHistory,
  normalizeLogLevel,
  normalizeSemver,
  packageDirRel,
  packageShard,
  parseDotnetReleasesIndexJson,
  parseDotnetReleasesJson,
  parseGithubDigest,
  parseGithubDigestStrict,
  parseApprovedAliasesToml,
  parseGoReleasesJson,
  parseNodeIndexJson,
  parsePackageFilterList,
  parseSetLatestSpecs,
  parseSha512Sums,
  parseShasums256,
  parseSingleDigest,
  parseTemurinAssetsJson,
  parseYqChecksums,
  parseZigIndexJson,
  readFeedSnapshotVersion,
  renderUpstreamTs,
  renderVersionsTs,
  resolveTmpRoot,
  selectChecksumProvenance,
  sortTargetKeys,
  type PackageReleasesData,
  type ReleaseRecord,
} from "./feed-lib.ts";

// Unit tests below are the permitted critical parser/checksum unit-test case:
// pure parsers and pure fail-closed policy decisions in feed-lib.ts that an
// integration run (network plus vget) cannot assert exactly or cheaply.

test("packageShard and packageDirRel: scoped <scope>/<name> 27-bucket shard (a-z letters, 0 for digits/non-letters) and fail closed on invalid ids", () => {
  assert.equal(packageShard("jqlang/jq"), "j");
  assert.equal(packageShard("orhun/git-cliff"), "o");
  assert.equal(packageShard("7zip/7zip"), "0");
  assert.equal(packageShard("0x/0x"), "0");
  assert.equal(packageShard("1password/1password"), "0");
  assert.equal(packageDirRel("jqlang/jq"), "packages/j/jqlang/jq");
  assert.equal(packageDirRel("orhun/git-cliff"), "packages/o/orhun/git-cliff");
  assert.equal(packageDirRel("7zip/7zip"), "packages/0/7zip/7zip");
  assert.equal(packageDirRel("0x/0x"), "packages/0/0x/0x");
  assert.equal(packageDirRel("1password/1password"), "packages/0/1password/1password");
  assert.equal(packageDirRel("my-org_1/my.pkg-name_2"), "packages/m/my-org_1/my.pkg-name_2");

  for (const bad of [
    "",
    "jq",
    "JQLANG/jq",
    "jqlang/JQ",
    "-scope/name",
    "scope/-name",
    ".scope/name",
    "scope/.name",
    "scope/name.",
    "scope/./name",
    "scope/name..part",
    "a/b/c",
    "jqlang/",
    "/jq",
    "con/name",
    "scope/con",
    "scope/name with space",
    "scope/name*x",
    "scope\\name",
    "../etc",
    "scope/" + "a".repeat(65),
  ]) {
    assert.throws(() => packageShard(bad), undefined, `expected packageShard(${JSON.stringify(bad)}) to throw`);
    assert.throws(() => packageDirRel(bad), undefined, `expected packageDirRel(${JSON.stringify(bad)}) to throw`);
  }
});

test("parseApprovedAliasesToml: prototype-safe [aliases] parsing and fail-closed validation", () => {
  const parsed = parseApprovedAliasesToml(
    `# curator-approved aliases\n[aliases]\njq = "jqlang/jq"\nrg = "burntsushi/ripgrep" # trailing comment\nconstructor = "jqlang/jq"\n`,
  );
  assert.equal(Object.getPrototypeOf(parsed), null);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, "constructor"), true);
  assert.equal(parsed["jq"], "jqlang/jq");
  assert.equal(parsed["rg"], "burntsushi/ripgrep");
  assert.equal(parsed["constructor"], "jqlang/jq");
  assert.equal(parsed["toString"], undefined);

  assert.deepEqual(parseApprovedAliasesToml("[aliases]\n"), Object.create(null));
  assert.throws(() => parseApprovedAliasesToml("jq = \"jqlang/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\njq = \"jqlang/jq\"\njq = \"mikefarah/yq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\n[aliases]\njq = \"jqlang/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[other]\njq = \"jqlang/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\njq = \"jqlang/jq\"\n[other]\nx = \"a/b\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\nBad = \"jqlang/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\nbad/alias = \"jqlang/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\n-alias = \"jqlang/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\ncon = \"jqlang/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\njq = \"jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\njq = \"a/b/c\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\njq = \"Bad/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\njq = \"con/jq\"\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\njq = 42\n"));
  assert.throws(() => parseApprovedAliasesToml("[aliases]\nnonsense\n"));
});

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

test("compareSemver: full SemVer 2.0.0 prerelease identifier precedence", () => {
  assert.ok(compareSemver("1.0.0-2", "1.0.0-10") < 0);
  assert.ok(compareSemver("1.0.0-1", "1.0.0-alpha") < 0);
  assert.ok(compareSemver("1.0.0-alpha", "1.0.0-alpha.1") < 0);
  assert.ok(compareSemver("1.0.0-alpha.1", "1.0.0-alpha.beta") < 0);
  assert.ok(compareSemver("1.0.0-beta", "1.0.0-beta.2") < 0);
  assert.ok(compareSemver("1.0.0-rc.2", "1.0.0-rc.10") < 0);
  assert.ok(compareSemver("1.0.0-9007199254740993", "1.0.0-9007199254740992") > 0);
  assert.equal(compareSemver("1.0.0-alpha.1", "1.0.0-alpha.1"), 0);
});

test("highestSemver selects numeric prerelease rc.10 over rc.2", () => {
  const versions: Record<string, ReleaseRecord> = {
    "1.0.0-rc.2": {
      tag: "v1.0.0-rc.2",
      releasedAt: "2026-01-01T00:00:00Z",
      sources: { "linux-x86_64": SOURCE_A },
    },
    "1.0.0-rc.10": {
      tag: "v1.0.0-rc.10",
      releasedAt: "2026-01-02T00:00:00Z",
      sources: { "linux-x86_64": SOURCE_A },
    },
  };
  const cleared = clearLatestPin(
    releaseData({ latest: "1.0.0-rc.2", latestPin: "1.0.0-rc.2", versions }),
  );
  assert.equal(cleared.data.latest, "1.0.0-rc.10");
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

test("parseShasums and parseYqChecksums: prototype-free records preserve own __proto__ keys", () => {
  const sha = "a".repeat(64);
  const parsed = parseShasums256(`${sha}  __proto__\n`);
  assert.equal(Object.getPrototypeOf(parsed), null);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, "__proto__"), true);
  assert.equal(parsed["__proto__"], sha);
  assert.equal(parsed["toString"], undefined);

  const cols = Array.from({ length: 19 }, (_, idx) => (idx === 18 ? sha : "col"));
  cols[0] = "__proto__";
  const yq = parseYqChecksums(`${cols.join(" ")}\n`);
  assert.equal(Object.getPrototypeOf(yq), null);
  assert.equal(Object.prototype.hasOwnProperty.call(yq, "__proto__"), true);
  assert.equal(yq["__proto__"], sha);
  assert.equal(yq["constructor"], undefined);
  assert.equal(Object.getPrototypeOf({}), Object.prototype);
});

test("prototype-safe records: JSON-parsed own __proto__ keys preserved without pollution", () => {
  const sha = "f".repeat(64);
  const sources = JSON.parse(
    `{"__proto__":{"asset":"evil.tar.gz","sha256":"${sha}","provenance":"upstream-sha256-file"}}`,
  ) as Record<string, { asset: string; sha256: string; provenance: "upstream-sha256-file" }>;
  const existing = releaseData({
    versions: {
      "1.0.0": {
        tag: "v1.0.0",
        releasedAt: "2026-01-01T00:00:00Z",
        sources,
      },
    },
  });
  const merged = mergeReleaseHistory(existing, {
    version: "1.0.0",
    tag: "v1.0.0",
    releasedAt: "2099-12-31T23:59:59Z",
    sources,
  });
  const outSources = merged.data.versions["1.0.0"]!.sources;
  assert.equal(Object.getPrototypeOf(outSources), null);
  assert.equal(Object.prototype.hasOwnProperty.call(outSources, "__proto__"), true);
  assert.equal(outSources["__proto__"]!.asset, "evil.tar.gz");

  const versions = JSON.parse(
    '{"__proto__":{"tag":"v0.0.0","releasedAt":"2026-01-01T00:00:00Z","sources":{}}}',
  ) as Record<string, ReleaseRecord>;
  const cleared = clearLatestPin({ latest: "0.0.0", versions });
  assert.equal(Object.getPrototypeOf(cleared.data.versions), null);
  assert.equal(Object.prototype.hasOwnProperty.call(cleared.data.versions, "__proto__"), true);
  assert.equal(cleared.data.versions["__proto__"]!.tag, "v0.0.0");

  // An inherited Object.prototype key must not be treated as an existing release.
  const mergedInherited = mergeReleaseHistory(releaseData(), {
    version: "toString",
    tag: "v-inherited",
    releasedAt: "2026-01-01T00:00:00Z",
    sources: { "linux-x86_64": SOURCE_A },
  });
  assert.equal(Object.prototype.hasOwnProperty.call(mergedInherited.data.versions, "toString"), true);
  assert.equal(mergedInherited.data.versions["toString"]!.tag, "v-inherited");

  assert.equal(Object.getPrototypeOf({}), Object.prototype);
  const proto = Object.prototype as Record<string, unknown>;
  assert.equal(proto["asset"], undefined);
  assert.equal(proto["tag"], undefined);
  assert.equal(proto["sha256"], undefined);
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

test("enforceMonotonicSnapshotVersion: bumps when new <= prev, no-op when new > prev, and fails closed on malformed versions", () => {
  const base = {
    schema_version: 2,
    name: "vaelget-feed",
    base_url: "https://example.invalid/feed",
    generated_at: "2026-12-16T18:11:24Z",
    flat: { catalog: "catalog.ndjson.zst", shard_scheme: "scope-27bucket" },
  };

  // New snapshot_version <= previous: bump to prev + 1, preserving other fields.
  const bumped = enforceMonotonicSnapshotVersion(
    JSON.stringify({ ...base, snapshot_version: 1 }, null, 2),
    166,
  );
  assert.equal(bumped.bumpRequired, true);
  assert.equal(bumped.snapshotVersion, 167);
  const bumpedDoc = JSON.parse(bumped.json) as Record<string, unknown>;
  assert.equal(bumpedDoc.snapshot_version, 167);
  for (const [key, value] of Object.entries(base)) {
    assert.deepEqual(bumpedDoc[key], value);
  }

  // Equal value also bumps.
  const equalBumped = enforceMonotonicSnapshotVersion(
    JSON.stringify({ ...base, snapshot_version: 166 }),
    166,
  );
  assert.equal(equalBumped.bumpRequired, true);
  assert.equal(equalBumped.snapshotVersion, 167);

  // New snapshot_version already greater: no-op, original text preserved.
  const newerRaw = JSON.stringify({ ...base, snapshot_version: 200 }, null, 2);
  const noop = enforceMonotonicSnapshotVersion(newerRaw, 166);
  assert.equal(noop.bumpRequired, false);
  assert.equal(noop.snapshotVersion, 200);
  assert.equal(noop.json, newerRaw);

  // Malformed snapshot_version fails closed (parser and enforcement).
  for (const bad of [
    "{}",
    '{"snapshot_version":null}',
    '{"snapshot_version":"166"}',
    '{"snapshot_version":1.5}',
    '{"snapshot_version":-1}',
    '{"snapshot_version":1e400}',
    "not json",
    "[]",
  ]) {
    assert.throws(() => readFeedSnapshotVersion(bad), undefined, `expected readFeedSnapshotVersion(${bad}) to throw`);
    assert.throws(
      () => enforceMonotonicSnapshotVersion(bad, 166),
      undefined,
      `expected enforceMonotonicSnapshotVersion(${bad}) to throw`,
    );
  }
  assert.equal(readFeedSnapshotVersion('{"snapshot_version":0}'), 0);
  assert.throws(() =>
    enforceMonotonicSnapshotVersion(JSON.stringify({ ...base, snapshot_version: 1 }), -1),
  );
  assert.throws(() =>
    enforceMonotonicSnapshotVersion(JSON.stringify({ ...base, snapshot_version: 1 }), 1.5),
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


const SOURCE_A = {
  asset: "tool-linux.tar.gz",
  sha256: "a".repeat(64),
  provenance: "github-asset-digest-verified" as const,
};
const SOURCE_B = {
  asset: "tool-win.zip",
  sha256: "b".repeat(64),
  provenance: "upstream-sha256-file" as const,
};

function releaseData(overrides: Partial<PackageReleasesData> = {}): PackageReleasesData {
  return {
    latest: "1.0.0",
    versions: {
      "1.0.0": {
        tag: "v1.0.0",
        releasedAt: "2026-01-01T00:00:00Z",
        sources: { "linux-x86_64": SOURCE_A },
      },
    },
    ...overrides,
  };
}

test("sortTargetKeys: canonical target order then lexicographic extras", () => {
  const input = [
    "windows-aarch64",
    "extra-z",
    "linux-aarch64-musl",
    "macos-x86_64",
    "linux-x86_64",
    "linux-aarch64",
    "windows-x86_64",
    "linux-x86_64-musl",
    "macos-aarch64",
    "linux-aarch64-gnu",
    "linux-x86_64-gnu",
    "extra-a",
    "linux-x86_64",
  ];
  assert.deepEqual(sortTargetKeys(input), [
    "linux-x86_64-gnu",
    "linux-x86_64-musl",
    "linux-x86_64",
    "linux-aarch64-gnu",
    "linux-aarch64-musl",
    "linux-aarch64",
    "macos-x86_64",
    "macos-aarch64",
    "windows-x86_64",
    "windows-aarch64",
    "extra-a",
    "extra-z",
  ]);
});

test("mergeReleaseHistory: append-only addition and ascending version order", () => {
  const existing = releaseData();
  const incoming = {
    version: "2.0.0",
    tag: "v2.0.0",
    releasedAt: "2026-02-01T00:00:00Z",
    sources: {
      "windows-x86_64": SOURCE_B,
      "linux-x86_64": { ...SOURCE_A, sha256: "c".repeat(64) },
    },
  };
  const merged = mergeReleaseHistory(existing, incoming);
  assert.equal(merged.changed, true);
  assert.equal(merged.data.latest, "2.0.0");
  assert.equal(merged.data.latestPin, undefined);
  assert.deepEqual(Object.keys(merged.data.versions), ["1.0.0", "2.0.0"]);
  assert.deepEqual(Object.keys(merged.data.versions["2.0.0"]!.sources), [
    "linux-x86_64",
    "windows-x86_64",
  ]);
  assert.equal(merged.data.versions["1.0.0"]!.releasedAt, "2026-01-01T00:00:00Z");
  assert.equal(merged.data.versions["2.0.0"]!.releasedAt, "2026-02-01T00:00:00Z");
});

test("mergeReleaseHistory: identical version preserves releasedAt and reports unchanged", () => {
  const existing = releaseData();
  const same = mergeReleaseHistory(existing, {
    version: "1.0.0",
    tag: "v1.0.0",
    releasedAt: "2099-12-31T23:59:59Z",
    sources: { "linux-x86_64": SOURCE_A },
  });
  assert.equal(same.changed, false);
  assert.equal(same.data.versions["1.0.0"]!.releasedAt, "2026-01-01T00:00:00Z");

  const staleLatest = releaseData({ latest: "0.9.0" });
  const fixed = mergeReleaseHistory(staleLatest, {
    version: "1.0.0",
    tag: "v1.0.0",
    releasedAt: "2099-12-31T23:59:59Z",
    sources: { "linux-x86_64": SOURCE_A },
  });
  assert.equal(fixed.changed, true);
  assert.equal(fixed.data.latest, "1.0.0");
  assert.equal(fixed.data.versions["1.0.0"]!.releasedAt, "2026-01-01T00:00:00Z");
});

test("mergeReleaseHistory: fails closed on conflicting existing version unless forceRefresh", () => {
  const existing = releaseData();
  assert.throws(() =>
    mergeReleaseHistory(existing, {
      version: "1.0.0",
      tag: "v1.0.0",
      releasedAt: "2026-02-01T00:00:00Z",
      sources: { "linux-x86_64": { ...SOURCE_A, sha256: "d".repeat(64) } },
    }),
  );
  assert.throws(() =>
    mergeReleaseHistory(existing, {
      version: "1.0.0",
      tag: "v1.0.1",
      releasedAt: "2026-02-01T00:00:00Z",
      sources: { "linux-x86_64": SOURCE_A },
    }),
  );
  const forced = mergeReleaseHistory(
    existing,
    {
      version: "1.0.0",
      tag: "v1.0.1",
      releasedAt: "2026-02-01T00:00:00Z",
      sources: { "linux-x86_64": { ...SOURCE_A, sha256: "d".repeat(64) } },
    },
    { forceRefresh: true },
  );
  assert.equal(forced.changed, true);
  assert.equal(forced.data.versions["1.0.0"]!.tag, "v1.0.1");
  assert.equal(forced.data.versions["1.0.0"]!.releasedAt, "2026-02-01T00:00:00Z");
});

test("mergeReleaseHistory: honors latestPin and otherwise advances latest to highest SemVer", () => {
  const twoVersions: Record<string, ReleaseRecord> = {
    "1.0.0": {
      tag: "v1.0.0",
      releasedAt: "2026-01-01T00:00:00Z",
      sources: { "linux-x86_64": SOURCE_A },
    },
    "2.0.0": {
      tag: "v2.0.0",
      releasedAt: "2026-02-01T00:00:00Z",
      sources: { "linux-x86_64": SOURCE_A },
    },
  };
  const pinned = releaseData({ latest: "1.0.0", latestPin: "1.0.0", versions: twoVersions });
  const mergedPinned = mergeReleaseHistory(pinned, {
    version: "3.0.0",
    tag: "v3.0.0",
    releasedAt: "2026-03-01T00:00:00Z",
    sources: { "linux-x86_64": SOURCE_A },
  });
  assert.equal(mergedPinned.changed, true);
  assert.equal(mergedPinned.data.latest, "1.0.0");
  assert.equal(mergedPinned.data.latestPin, "1.0.0");

  const unpinned = releaseData({ latest: "2.0.0", versions: twoVersions });
  const mergedUnpinned = mergeReleaseHistory(unpinned, {
    version: "3.0.0",
    tag: "v3.0.0",
    releasedAt: "2026-03-01T00:00:00Z",
    sources: { "linux-x86_64": SOURCE_A },
  });
  assert.equal(mergedUnpinned.data.latest, "3.0.0");
  assert.equal(mergedUnpinned.data.latestPin, undefined);
});

test("applyLatestPin and clearLatestPin: pin validation and idempotence", () => {
  const versions: Record<string, ReleaseRecord> = {
    "1.0.0": { tag: "v1.0.0", releasedAt: "2026-01-01T00:00:00Z", sources: { "linux-x86_64": SOURCE_A } },
    "2.0.0": { tag: "v2.0.0", releasedAt: "2026-02-01T00:00:00Z", sources: { "linux-x86_64": SOURCE_A } },
  };
  const existing = releaseData({ latest: "2.0.0", versions });
  assert.throws(() => applyLatestPin(existing, "9.9.9"));
  const pinned = applyLatestPin(existing, "1.0.0");
  assert.equal(pinned.changed, true);
  assert.equal(pinned.data.latest, "1.0.0");
  assert.equal(pinned.data.latestPin, "1.0.0");
  const pinnedAgain = applyLatestPin(pinned.data, "1.0.0");
  assert.equal(pinnedAgain.changed, false);

  const cleared = clearLatestPin(pinned.data);
  assert.equal(cleared.changed, true);
  assert.equal(cleared.data.latest, "2.0.0");
  assert.equal("latestPin" in cleared.data, false);
  const clearedAgain = clearLatestPin(cleared.data);
  assert.equal(clearedAgain.changed, false);
});

test("parsePackageFilterList and parseSetLatestSpecs: comma/repeated parsing, scoped IDs, approved aliases, and fail-closed validation", () => {
  const ids = ["jqlang/jq", "mikefarah/yq", "filosottile/age", "burntsushi/ripgrep"];
  const aliases = parseApprovedAliasesToml(
    `[aliases]\njq = "jqlang/jq"\nyq = "mikefarah/yq"\nage = "filosottile/age"\nrg = "burntsushi/ripgrep"\nripgrep = "burntsushi/ripgrep"\n`,
  );
  assert.deepEqual(parsePackageFilterList("", ids), []);
  assert.deepEqual(parsePackageFilterList(undefined, ids), []);
  assert.deepEqual(parsePackageFilterList("jqlang/jq, mikefarah/yq, jqlang/jq", ids), [
    "jqlang/jq",
    "mikefarah/yq",
  ]);
  assert.deepEqual(parsePackageFilterList(["jqlang/jq,filosottile/age", "mikefarah/yq"], ids), [
    "jqlang/jq",
    "filosottile/age",
    "mikefarah/yq",
  ]);
  assert.deepEqual(parsePackageFilterList("jqlang/jq, yq, jq", ids, aliases), [
    "jqlang/jq",
    "mikefarah/yq",
  ]);
  assert.deepEqual(parsePackageFilterList(["rg, jqlang/jq", "ripgrep"], ids, aliases), [
    "burntsushi/ripgrep",
    "jqlang/jq",
  ]);
  assert.throws(() => parsePackageFilterList("jq,nope", ids, aliases));
  assert.throws(() => parsePackageFilterList("jq", ids));
  assert.throws(() => parsePackageFilterList("unknown_id", ids, aliases));

  assert.deepEqual(parseSetLatestSpecs("jqlang/jq=1.8.1,mikefarah/yq=2.0.0-rc.1", ids), [
    { id: "jqlang/jq", version: "1.8.1" },
    { id: "mikefarah/yq", version: "2.0.0-rc.1" },
  ]);
  assert.deepEqual(parseSetLatestSpecs("jq=1.8.1,yq=2.0.0-rc.1", ids, aliases), [
    { id: "jqlang/jq", version: "1.8.1" },
    { id: "mikefarah/yq", version: "2.0.0-rc.1" },
  ]);
  assert.deepEqual(parseSetLatestSpecs(["jq=1.8.1", "mikefarah/yq=2.0.0"], ids, aliases), [
    { id: "jqlang/jq", version: "1.8.1" },
    { id: "mikefarah/yq", version: "2.0.0" },
  ]);
  assert.deepEqual(parseSetLatestSpecs("jq=1.8.2+build.1", ids, aliases), [
    { id: "jqlang/jq", version: "1.8.2+build.1" },
  ]);
  assert.deepEqual(parseSetLatestSpecs("jq=1.8.1,jqlang/jq=1.8.1", ids, aliases), [
    { id: "jqlang/jq", version: "1.8.1" },
  ]);
  assert.deepEqual(parseSetLatestSpecs("", ids), []);
  assert.throws(() => parseSetLatestSpecs("nope=1.0.0", ids, aliases));
  assert.throws(() => parseSetLatestSpecs("jq", ids, aliases));
  assert.throws(() => parseSetLatestSpecs("jq=", ids, aliases));
  assert.throws(() => parseSetLatestSpecs("jq=1.8", ids, aliases));
  assert.throws(() => parseSetLatestSpecs("jq=1.0.0,jq=2.0.0", ids, aliases));
  assert.throws(() => parseSetLatestSpecs("jq=1.0.0,jqlang/jq=2.0.0", ids, aliases));
});

test("renderVersionsTs: canonical version/source ordering and latestPin emission", () => {
  const data: PackageReleasesData = {
    latest: "1.0.0",
    latestPin: "1.0.0",
    versions: {
      "2.0.0": {
        tag: "v2.0.0",
        releasedAt: "2026-02-01T00:00:00Z",
        sources: { "windows-x86_64": SOURCE_B, "linux-x86_64": SOURCE_A },
      },
      "1.0.0": {
        tag: "v1.0.0",
        releasedAt: "2026-01-01T00:00:00Z",
        sources: {
          "linux-aarch64": { ...SOURCE_A, url: "https://example.invalid/linux-arm.tar.gz" },
        },
      },
    },
  };
  const rendered = renderVersionsTs(data);
  assert.ok(rendered.startsWith("// Machine-updated by eng/update-feed.vts. Do not edit checksums by hand.\n"));
  assert.ok(rendered.includes("export const RELEASES = {"));
  assert.ok(rendered.includes("  latestPin: \"1.0.0\","));
  assert.ok(rendered.includes("} as const;\n"));
  const versionsPos = rendered.indexOf("  versions: {");
  const v1Pos = rendered.indexOf('    "1.0.0": {');
  const v2Pos = rendered.indexOf('    "2.0.0": {');
  assert.ok(versionsPos < v1Pos && v1Pos < v2Pos);
  const v2Block = rendered.slice(v2Pos);
  assert.ok(v2Block.indexOf('"linux-x86_64"') < v2Block.indexOf('"windows-x86_64"'));
  assert.ok(rendered.includes('url: "https://example.invalid/linux-arm.tar.gz"'));

  const unpinned = renderVersionsTs({ ...data, latestPin: undefined });
  assert.equal(unpinned.includes("latestPin:"), false);
});
