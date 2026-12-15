import test from "node:test";
import assert from "node:assert/strict";

import {
  compareSemver,
  normalizeSemver,
  parseDotnetReleasesIndexJson,
  parseDotnetReleasesJson,
  parseGithubDigest,
  parseGoReleasesJson,
  parseNodeIndexJson,
  parseSha512Sums,
  parseShasums256,
  parseSingleDigest,
  parseTemurinAssetsJson,
  parseYqChecksums,
  parseZigIndexJson,
  renderUpstreamTs,
} from "./feed-lib.ts";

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
