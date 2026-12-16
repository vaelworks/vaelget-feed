import { tmpdir as osTmpdir } from "node:os";

export type Provenance =
  | "upstream-json-sha256"
  | "upstream-sha256-file"
  | "upstream-sha512-verified-https-sha256"
  | "github-asset-digest-verified"
  | "https-computed";

export interface UpstreamSourceEntry {
  readonly asset: string;
  readonly url?: string;
  readonly sha256: string;
  readonly provenance: Provenance;
}

export interface UpstreamManifestData {
  readonly version: string;
  readonly tag: string;
  readonly updatedAt: string;
  readonly sources: Readonly<Record<string, UpstreamSourceEntry>>;
}

export interface ParsedTargetRef {
  readonly asset: string;
  readonly url: string;
  readonly sha256?: string;
  readonly sha512?: string;
  readonly provenance?: Provenance;
}

const HEX_64_RE = /^[0-9a-f]{64}$/;
const HEX_128_RE = /^[0-9a-f]{128}$/;
const PACKAGE_SEGMENT_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const WINDOWS_RESERVED_DEVICES = new Set([
  "con",
  "prn",
  "aux",
  "nul",
  "com1",
  "com2",
  "com3",
  "com4",
  "com5",
  "com6",
  "com7",
  "com8",
  "com9",
  "lpt1",
  "lpt2",
  "lpt3",
  "lpt4",
  "lpt5",
  "lpt6",
  "lpt7",
  "lpt8",
  "lpt9",
]);

/**
 * Validate one scoped package identity segment (`scope`, `name`, or alias):
 * 1..=64 lowercase ASCII letters, digits, `-`, `_`, or `.`; rejects leading
 * `-`/`.`, trailing `.`, `..`, and Windows reserved device names.
 */
function isValidIdentitySegment(segment: string): boolean {
  if (typeof segment !== "string" || !PACKAGE_SEGMENT_RE.test(segment)) return false;
  if (segment.endsWith(".") || segment.includes("..")) return false;
  const stem = segment.split(".")[0]!.toLowerCase();
  return !WINDOWS_RESERVED_DEVICES.has(stem);
}

/** Parse and validate a canonical scoped `<scope>/<name>` package id. */
function parseScopedPackageId(id: string): { scope: string; name: string } {
  if (typeof id !== "string") {
    throw new Error(`invalid package id: ${JSON.stringify(id)}`);
  }
  const slash = id.indexOf("/");
  if (slash <= 0 || slash === id.length - 1 || id.indexOf("/", slash + 1) !== -1) {
    throw new Error(`invalid package id: ${JSON.stringify(id)} (expected <scope>/<name>)`);
  }
  const scope = id.slice(0, slash);
  const name = id.slice(slash + 1);
  if (!isValidIdentitySegment(scope) || !isValidIdentitySegment(name)) {
    throw new Error(`invalid package id: ${JSON.stringify(id)}`);
  }
  return { scope, name };
}

/**
 * Validate a canonical scoped package id (`<scope>/<name>`) and return its
 * 27-bucket shard directory name derived from the scope's first character:
 * leading `a`-`z` letters map to themselves, while digits (`0`-`9`) and any
 * other leading non-letter collapse to the `"0"` bucket.
 * Throws on empty, uppercase, path-traversal, reserved, or otherwise invalid ids.
 */
export function packageShard(id: string): string {
  const { scope } = parseScopedPackageId(id);
  return /^[a-z]$/.test(scope[0]!) ? scope[0]! : "0";
}

/** Return the repo-relative 27-bucket sharded package directory `packages/<shard>/<scope>/<name>`. */
export function packageDirRel(id: string): string {
  const { scope, name } = parseScopedPackageId(id);
  return `packages/${packageShard(id)}/${scope}/${name}`;
}

/** Strip a TOML `#` comment while respecting double-quoted strings. */
function stripTomlComment(line: string): string {
  let inString = false;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === "#") {
      return line.slice(0, i);
    }
  }
  return line;
}

/**
 * Parse curator-approved `aliases.toml` (`[aliases]` table of
 * `alias = "<scope>/<name>"` string entries) into a prototype-less map.
 * Fails closed on duplicate keys or tables, unsupported tables/values,
 * invalid aliases, and invalid scoped package ids.
 */
export function parseApprovedAliasesToml(raw: string): Record<string, string> {
  if (typeof raw !== "string") {
    throw new Error("aliases TOML input must be a string");
  }
  const out = emptyRecord<string>();
  let inAliasesTable = false;
  let sawAliasesTable = false;
  for (const rawLine of raw.replace(/\r\n?/g, "\n").split("\n")) {
    const line = stripTomlComment(rawLine).trim();
    if (line === "") continue;
    if (line.startsWith("[") && line.endsWith("]")) {
      const table = line.slice(1, -1).trim();
      if (table !== "aliases") {
        throw new Error(`unsupported aliases TOML table: [${table}]`);
      }
      if (sawAliasesTable) {
        throw new Error("duplicate [aliases] table in aliases TOML");
      }
      sawAliasesTable = true;
      inAliasesTable = true;
      continue;
    }
    if (!inAliasesTable) {
      throw new Error(`aliases TOML entry outside [aliases] table: ${JSON.stringify(line)}`);
    }
    const match = /^([A-Za-z0-9_.-]+)\s*=\s*"([^"\\]*)"\s*$/.exec(line);
    if (!match) {
      throw new Error(`invalid aliases TOML entry: ${JSON.stringify(line)}`);
    }
    const alias = match[1]!;
    const target = match[2]!;
    if (!isValidIdentitySegment(alias)) {
      throw new Error(`invalid alias in aliases TOML: ${JSON.stringify(alias)}`);
    }
    try {
      parseScopedPackageId(target);
    } catch {
      throw new Error(`invalid package id for alias ${JSON.stringify(alias)} in aliases TOML: ${JSON.stringify(target)}`);
    }
    if (hasOwn(out, alias)) {
      throw new Error(`duplicate alias in aliases TOML: ${JSON.stringify(alias)}`);
    }
    out[alias] = target;
  }
  if (!sawAliasesTable) {
    throw new Error("aliases TOML is missing the [aliases] table");
  }
  return out;
}

/** Create a prototype-less dictionary safe for arbitrary external keys. */
function emptyRecord<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>;
}

function hasOwn(record: Readonly<Record<string, unknown>>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key);
}

export function isValidSha256(value: string): boolean {
  return HEX_64_RE.test(value.trim().toLowerCase());
}

export function isValidSha512(value: string): boolean {
  return HEX_128_RE.test(value.trim().toLowerCase());
}

export function normalizeSha256(value: string, label = "sha256"): string {
  const norm = value.trim().toLowerCase();
  if (!HEX_64_RE.test(norm)) {
    throw new Error(`invalid ${label} digest: expected 64 lowercase hex characters`);
  }
  return norm;
}

export function normalizeSha512(value: string, label = "sha512"): string {
  const norm = value.trim().toLowerCase();
  if (!HEX_128_RE.test(norm)) {
    throw new Error(`invalid ${label} digest: expected 128 lowercase hex characters`);
  }
  return norm;
}

export function parseGithubDigest(digest: string | null | undefined): string | null {
  if (!digest) return null;
  const trimmed = digest.trim().toLowerCase();
  if (!trimmed.startsWith("sha256:")) return null;
  const hex = trimmed.slice("sha256:".length);
  return HEX_64_RE.test(hex) ? hex : null;
}

/** Assert a URL uses HTTPS. Throws on any non-HTTPS (or empty) value. */
export function assertHttpsUrl(url: string, label = "URL"): string {
  if (!url || !url.startsWith("https://")) {
    throw new Error(`refusing non-HTTPS ${label}: ${url}`);
  }
  return url;
}

/**
 * Strict GitHub digest parser: returns null only when absent, throws when present but malformed.
 * This distinguishes "no digest" from "invalid digest" so callers can fail closed.
 */
export function parseGithubDigestStrict(
  digest: string | null | undefined,
  label = "GitHub asset.digest",
): string | null {
  if (digest === null || digest === undefined || digest.trim() === "") return null;
  const parsed = parseGithubDigest(digest);
  if (parsed === null) {
    throw new Error(`invalid ${label}: expected sha256:<64 lowercase hex>, got ${JSON.stringify(digest)}`);
  }
  return parsed;
}

export interface ChecksumProvenanceInput {
  readonly label?: string;
  /** SHA-256 from an official upstream checksum file or JSON. */
  readonly upstreamSha256?: string | null;
  /** SHA-512 from an official upstream checksum file or JSON. */
  readonly upstreamSha512?: string | null;
  /** Raw GitHub `asset.digest` value (may be absent or malformed). */
  readonly githubDigest?: string | null;
  /** Only explicit opt-in allows the unverified HTTPS-computed fallback. */
  readonly allowUnverifiedHttpsFallback?: boolean;
}

export interface ChecksumProvenanceDecision {
  readonly provenance: Provenance;
  readonly sha256?: string;
  readonly sha512?: string;
  readonly githubSha256: string | null;
}

/**
 * Pure fail-closed checksum provenance policy (Tier 1/2/3).
 * Throws on malformed GitHub digest, on upstream/GitHub mismatch, and when
 * neither an upstream checksum nor a valid GitHub SHA-256 digest exists
 * (unless allowUnverifiedHttpsFallback is explicitly true).
 */
export function selectChecksumProvenance(input: ChecksumProvenanceInput): ChecksumProvenanceDecision {
  const label = input.label ?? "asset";
  const githubSha256 = parseGithubDigestStrict(input.githubDigest, `${label} GitHub asset.digest`);
  if (input.upstreamSha256) {
    const sha256 = normalizeSha256(input.upstreamSha256, `${label} upstream sha256`);
    if (githubSha256 && githubSha256 !== sha256) {
      throw new Error(
        `${label}: checksum mismatch between upstream file (${sha256}) and GitHub asset.digest (${githubSha256})`,
      );
    }
    return { provenance: "upstream-sha256-file", sha256, githubSha256 };
  }
  if (input.upstreamSha512) {
    const sha512 = normalizeSha512(input.upstreamSha512, `${label} upstream sha512`);
    return { provenance: "upstream-sha512-verified-https-sha256", sha512, githubSha256 };
  }
  if (githubSha256) {
    return { provenance: "github-asset-digest-verified", sha256: githubSha256, githubSha256 };
  }
  if (input.allowUnverifiedHttpsFallback) {
    return { provenance: "https-computed", githubSha256 };
  }
  throw new Error(
    `${label}: fail-closed checksum provenance: no upstream checksum and no valid GitHub asset.digest (set ALLOW_UNVERIFIED_HTTPS_FALLBACK=1 only to explicitly allow https-computed)`,
  );
}

export interface FeedSigningInput {
  readonly needsSign: boolean;
  readonly forceResign: boolean;
  readonly requireFeedSig: boolean;
  readonly hasSigningKey: boolean;
  readonly hasPubkey: boolean;
  readonly hasSig: boolean;
  /**
   * Explicit unsigned-bootstrap opt-in (ALLOW_UNSIGNED_FEED=1). Without it,
   * needing a signature with no signing key fails closed even when no
   * pubkey exists yet.
   */
  readonly allowUnsigned?: boolean;
}

export interface FeedSigningDecision {
  readonly shouldSign: boolean;
  readonly shouldRequireSig: boolean;
  readonly verifyWithPubkey: boolean;
}

/**
 * Pure fail-closed signing/verification policy.
 * Throws when FORCE_RESIGN or REQUIRE_FEED_SIG is set without a signing key,
 * when REQUIRE_FEED_SIG is set without a pubkey, and whenever signing is
 * needed but no signing key is available (even when no pubkey exists yet),
 * unless allowUnsigned is explicitly true (ALLOW_UNSIGNED_FEED=1 bootstrap).
 * Whenever a pubkey exists on disk, verification requires a signature.
 */
export function decideFeedSigning(input: FeedSigningInput): FeedSigningDecision {
  if ((input.forceResign || input.requireFeedSig) && !input.hasSigningKey) {
    throw new Error(
      "fail-closed signing: FORCE_RESIGN/REQUIRE_FEED_SIG requires VAELGET_FEED_SIGNING_KEY, but it is missing",
    );
  }
  if (input.requireFeedSig && !input.hasPubkey) {
    throw new Error("fail-closed signing: REQUIRE_FEED_SIG is true but ./vaelget-feed.pub is missing");
  }
  if (input.needsSign && !input.hasSigningKey && input.allowUnsigned !== true) {
    throw new Error(
      "fail-closed signing: feed needs signing but VAELGET_FEED_SIGNING_KEY is missing (set ALLOW_UNSIGNED_FEED=1 only for an explicit unsigned bootstrap)",
    );
  }
  const shouldRequireSig = input.requireFeedSig || input.hasPubkey;
  return {
    shouldSign: input.needsSign && input.hasSigningKey,
    shouldRequireSig,
    verifyWithPubkey: shouldRequireSig && input.hasPubkey,
  };
}

function isValidSnapshotVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && Number.isInteger(value) && value >= 0;
}

function parseFeedJsonObject(rawJson: string, label: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error(`invalid ${label}: not valid JSON`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(`invalid ${label}: expected a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

/**
 * Parse `snapshot_version` from a `feed.json` document. Fails closed unless it
 * is a finite non-negative integer.
 */
export function readFeedSnapshotVersion(rawJson: string, label = "feed.json"): number {
  const doc = parseFeedJsonObject(rawJson, label);
  const version = doc.snapshot_version;
  if (!isValidSnapshotVersion(version)) {
    throw new Error(`invalid ${label} snapshot_version: expected a finite non-negative integer`);
  }
  return version;
}

export interface MonotonicSnapshotVersionResult {
  readonly json: string;
  readonly bumpRequired: boolean;
  readonly snapshotVersion: number;
}

/**
 * Ensure a regenerated `feed.json` has a `snapshot_version` strictly greater
 * than `prevSnapshotVersion` (`Math.max(current, prev + 1)`), preserving all
 * other fields. When already strictly greater, returns the original text.
 */
export function enforceMonotonicSnapshotVersion(
  rawJson: string,
  prevSnapshotVersion: number,
): MonotonicSnapshotVersionResult {
  if (!isValidSnapshotVersion(prevSnapshotVersion)) {
    throw new Error("invalid previous snapshot_version: expected a finite non-negative integer");
  }
  const doc = parseFeedJsonObject(rawJson, "generated feed.json");
  const current = readFeedSnapshotVersion(rawJson, "generated feed.json");
  const next = Math.max(current, prevSnapshotVersion + 1);
  if (next === current) {
    return { json: rawJson, bumpRequired: false, snapshotVersion: current };
  }
  const updated = { ...doc, snapshot_version: next };
  return {
    json: JSON.stringify(updated, null, 2),
    bumpRequired: true,
    snapshotVersion: next,
  };
}

export type LogLevel = "normal" | "verbose" | "trace";

/**
 * Normalize LOG_LEVEL env / workflow input; empty means normal.
 * RUNNER_DEBUG="1" (GitHub Actions step-debug) upgrades normal to verbose;
 * an explicit verbose/trace level is never downgraded.
 */
export function normalizeLogLevel(
  value: string | null | undefined,
  runnerDebug?: string | boolean | null,
): LogLevel {
  let level: LogLevel = "normal";
  if (value !== null && value !== undefined && value.trim() !== "") {
    const v = value.trim().toLowerCase();
    if (v !== "normal" && v !== "verbose" && v !== "trace") {
      throw new Error(`invalid LOG_LEVEL ${JSON.stringify(value)}: expected normal|verbose|trace`);
    }
    level = v;
  }
  if ((runnerDebug === "1" || runnerDebug === true) && level === "normal") return "verbose";
  return level;
}

/** Resolve temp root honoring TMPDIR, falling back to the OS temp directory. */
export function resolveTmpRoot(explicit: string | null | undefined): string {
  return explicit && explicit.trim() !== "" ? explicit : osTmpdir();
}

export function normalizeSemver(
  raw: string,
  prefixes: readonly string[] = ["bun-v", "jq-", "go", "v"],
): string {
  let s = raw.trim();
  for (const prefix of prefixes) {
    if (s.startsWith(prefix)) {
      s = s.slice(prefix.length);
      break;
    }
  }
  const twoPart = /^(\d+)\.(\d+)$/.exec(s);
  if (twoPart) s = `${twoPart[1]}.${twoPart[2]}.0`;

  const match =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/.exec(
      s,
    );
  if (!match) {
    throw new Error(`cannot normalize SemVer from ${JSON.stringify(raw)}`);
  }
  return s;
}

export function isStableSemver(version: string): boolean {
  const idx = version.indexOf("-");
  const plusIdx = version.indexOf("+");
  if (idx < 0) return true;
  return plusIdx >= 0 && idx > plusIdx;
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) => {
    const plus = v.indexOf("+");
    const noBuild = plus >= 0 ? v.slice(0, plus) : v;
    const dash = noBuild.indexOf("-");
    const core = (dash >= 0 ? noBuild.slice(0, dash) : noBuild).split(".").map(Number);
    const pre = dash >= 0 ? noBuild.slice(dash + 1) : null;
    return { core, pre };
  };
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa.core[i] ?? 0) - (pb.core[i] ?? 0);
    if (diff !== 0) return diff;
  }
  if (pa.pre === null && pb.pre === null) return 0;
  if (pa.pre === null) return 1;
  if (pb.pre === null) return -1;
  const preA = pa.pre.split(".");
  const preB = pb.pre.split(".");
  const numericIdentifier = /^(0|[1-9]\d*)$/;
  const length = Math.max(preA.length, preB.length);
  for (let i = 0; i < length; i++) {
    if (i >= preA.length) return -1;
    if (i >= preB.length) return 1;
    const idA = preA[i]!;
    const idB = preB[i]!;
    const aNumeric = numericIdentifier.test(idA);
    const bNumeric = numericIdentifier.test(idB);
    if (aNumeric && bNumeric) {
      const numA = BigInt(idA);
      const numB = BigInt(idB);
      if (numA < numB) return -1;
      if (numA > numB) return 1;
    } else if (aNumeric) {
      return -1;
    } else if (bNumeric) {
      return 1;
    } else if (idA < idB) {
      return -1;
    } else if (idA > idB) {
      return 1;
    }
  }
  return 0;
}

function cleanAssetName(rawName: string): string {
  let name = rawName.trim();
  if (name.startsWith("*")) name = name.slice(1);
  if (name.startsWith("./")) name = name.slice(2);
  const slash = name.lastIndexOf("/");
  if (slash >= 0) name = name.slice(slash + 1);
  return name;
}

export function parseShasums(text: string, hexLen: 64 | 128): Record<string, string> {
  const out = emptyRecord<string>();
  const hexRe = hexLen === 64 ? HEX_64_RE : HEX_128_RE;
  for (const rawLine of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^([0-9a-fA-F]+)\s+(.+)$/.exec(line);
    if (!match) continue;
    const hex = match[1]!.toLowerCase();
    if (!hexRe.test(hex)) continue;
    const asset = cleanAssetName(match[2]!);
    if (asset) out[asset] = hex;
  }
  return out;
}

export function parseShasums256(text: string): Record<string, string> {
  return parseShasums(text, 64);
}

export function parseSha512Sums(text: string): Record<string, string> {
  return parseShasums(text, 128);
}

export function parseSingleDigest(text: string, expectedLen: 64 | 128): string {
  const cleaned = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  const psMatch = new RegExp(`^Hash\\s*:\\s*([0-9a-fA-F]{${expectedLen}})\\s*$`, "im").exec(cleaned);
  if (psMatch) {
    return expectedLen === 64
      ? normalizeSha256(psMatch[1]!, "single sha256 file")
      : normalizeSha512(psMatch[1]!, "single sha512 file");
  }
  const bsdMatch = new RegExp(`=\\s*([0-9a-fA-F]{${expectedLen}})\\s*$`, "m").exec(cleaned);
  if (bsdMatch) {
    return expectedLen === 64
      ? normalizeSha256(bsdMatch[1]!, "single sha256 file")
      : normalizeSha512(bsdMatch[1]!, "single sha512 file");
  }
  const lineRe = new RegExp(`^([0-9a-fA-F]{${expectedLen}})(?:\\s|$)`, "m");
  const lineMatch = lineRe.exec(cleaned);
  const token = lineMatch ? lineMatch[1]! : (cleaned.split(/\s+/)[0] ?? "");
  return expectedLen === 64
    ? normalizeSha256(token, "single sha256 file")
    : normalizeSha512(token, "single sha512 file");
}

export function parseYqChecksums(
  checksumsText: string,
  hashesOrderText?: string,
): Record<string, string> {
  let sha256Col = 18;
  if (hashesOrderText !== undefined) {
    const order = hashesOrderText
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const idx = order.indexOf("SHA-256");
    if (idx < 0) {
      throw new Error("SHA-256 not found in yq checksums_hashes_order");
    }
    sha256Col = idx + 1;
  }

  const out = emptyRecord<string>();
  for (const rawLine of checksumsText.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const cols = line.split(/\s+/);
    const asset = cols[0];
    const candidate = cols[sha256Col];
    if (!asset || !candidate) continue;
    const norm = candidate.toLowerCase();
    if (!HEX_64_RE.test(norm)) {
      throw new Error(`invalid yq SHA-256 at column ${sha256Col + 1} for ${asset}`);
    }
    out[cleanAssetName(asset)] = norm;
  }
  return out;
}

export function urlBasename(url: string): string {
  const noQuery = url.split("?")[0]!.split("#")[0]!;
  const idx = noQuery.lastIndexOf("/");
  if (idx < 0 || idx === noQuery.length - 1) {
    throw new Error(`cannot derive asset filename from URL: ${url}`);
  }
  return noQuery.slice(idx + 1);
}

interface GoDownloadFile {
  filename: string;
  os: string;
  arch: string;
  sha256: string;
  kind: string;
}

interface GoReleaseRecord {
  version: string;
  stable: boolean;
  files: GoDownloadFile[];
}

export function parseGoReleasesJson(rawJson: string): {
  version: string;
  tag: string;
  targets: Record<string, ParsedTargetRef>;
} {
  const releases = JSON.parse(rawJson) as GoReleaseRecord[];
  const stable = releases.find((r) => r.stable);
  if (!stable) throw new Error("no stable Go release found in go.dev/dl/?mode=json");

  const version = normalizeSemver(stable.version, ["go"]);
  const mapTarget = Object.assign(emptyRecord<string>(), {
    "linux:amd64": "linux-x86_64",
    "linux:arm64": "linux-aarch64",
    "darwin:amd64": "macos-x86_64",
    "darwin:arm64": "macos-aarch64",
    "windows:amd64": "windows-x86_64",
    "windows:arm64": "windows-aarch64",
  });

  const targets = emptyRecord<ParsedTargetRef>();
  for (const file of stable.files) {
    if (file.kind !== "archive") continue;
    const key = mapTarget[`${file.os}:${file.arch}`];
    if (!key) continue;
    const expectedExt = file.os === "windows" ? ".zip" : ".tar.gz";
    if (!file.filename.endsWith(expectedExt)) continue;
    targets[key] = {
      asset: file.filename,
      url: `https://go.dev/dl/${file.filename}`,
      sha256: normalizeSha256(file.sha256, `go ${key}`),
      provenance: "upstream-json-sha256",
    };
  }
  return { version, tag: stable.version, targets };
}

interface NodeIndexEntry {
  version: string;
  lts: string | false;
}

export function parseNodeIndexJson(rawJson: string): {
  version: string;
  tag: string;
  shasumsUrl: string;
} {
  const entries = JSON.parse(rawJson) as NodeIndexEntry[];
  const lts = entries.find((e) => typeof e.lts === "string" && e.lts.length > 0);
  if (!lts) throw new Error("no active LTS Node release found in nodejs.org/dist/index.json");
  const version = normalizeSemver(lts.version, ["v"]);
  return {
    version,
    tag: lts.version,
    shasumsUrl: `https://nodejs.org/dist/${lts.version}/SHASUMS256.txt`,
  };
}

interface ZigArtifact {
  tarball?: string;
  shasum?: string;
}

export function parseZigIndexJson(rawJson: string): {
  version: string;
  tag: string;
  targets: Record<string, ParsedTargetRef>;
} {
  const index = JSON.parse(rawJson) as Record<string, Record<string, ZigArtifact>>;
  const versions = Object.keys(index)
    .filter((k) => k !== "master")
    .map((k) => {
      try {
        const semver = normalizeSemver(k, []);
        return isStableSemver(semver) ? { key: k, semver } : null;
      } catch {
        return null;
      }
    })
    .filter((x): x is { key: string; semver: string } => x !== null)
    .sort((a, b) => compareSemver(b.semver, a.semver));

  const latest = versions[0];
  if (!latest) throw new Error("no stable Zig release found in ziglang.org/download/index.json");

  const entry = index[latest.key]!;
  const targetMap = Object.assign(emptyRecord<string>(), {
    "x86_64-linux": "linux-x86_64",
    "aarch64-linux": "linux-aarch64",
    "x86_64-macos": "macos-x86_64",
    "aarch64-macos": "macos-aarch64",
    "x86_64-windows": "windows-x86_64",
    "aarch64-windows": "windows-aarch64",
  });

  const targets = emptyRecord<ParsedTargetRef>();
  for (const [zigKey, canonKey] of Object.entries(targetMap)) {
    const art = entry[zigKey];
    if (!art?.tarball || !art.shasum) continue;
    assertHttpsUrl(art.tarball, `zig ${canonKey} tarball URL`);
    targets[canonKey] = {
      asset: urlBasename(art.tarball),
      url: art.tarball,
      sha256: normalizeSha256(art.shasum, `zig ${canonKey}`),
      provenance: "upstream-json-sha256",
    };
  }
  return { version: latest.semver, tag: latest.key, targets };
}

interface AdoptiumAsset {
  release_name: string;
  version: { semver: string };
  binary: {
    architecture: string;
    os: string;
    image_type: string;
    package: {
      checksum: string;
      link: string;
      name: string;
    };
  };
}

export function parseTemurinAssetsJson(rawJson: string): {
  version: string;
  tag: string;
  targets: Record<string, ParsedTargetRef>;
} {
  const items = JSON.parse(rawJson) as AdoptiumAsset[];
  const jdks = items.filter((item) => item.binary?.image_type === "jdk");
  if (!jdks.length) throw new Error("no JDK assets found in Adoptium API response");

  const mapTarget = Object.assign(emptyRecord<string>(), {
    "linux:x64": "linux-x86_64",
    "linux:aarch64": "linux-aarch64",
    "mac:x64": "macos-x86_64",
    "mac:aarch64": "macos-aarch64",
    "windows:x64": "windows-x86_64",
    "windows:aarch64": "windows-aarch64",
  });

  const anchor = jdks.find((i) => i.binary.os === "linux" && i.binary.architecture === "x64") ?? jdks[0]!;
  const version = normalizeSemver(anchor.version.semver, []);
  const tag = anchor.release_name;
  // Strictly align to the anchor release: a lagging platform (different
  // release_name) is omitted rather than mixed under the anchor version.
  const aligned = jdks.filter((item) => item.release_name === tag);

  const targets = emptyRecord<ParsedTargetRef>();
  for (const item of aligned) {
    const canonKey = mapTarget[`${item.binary.os}:${item.binary.architecture}`];
    if (!canonKey) continue;
    const pkg = item.binary.package;
    assertHttpsUrl(pkg.link, `temurin ${canonKey} package URL`);
    targets[canonKey] = {
      asset: pkg.name,
      url: pkg.link,
      sha256: normalizeSha256(pkg.checksum, `temurin ${canonKey}`),
      provenance: "upstream-json-sha256",
    };
  }
  return { version, tag, targets };
}

interface DotnetIndexChannel {
  "channel-version": string;
  "releases.json": string;
}

export function parseDotnetReleasesIndexJson(rawJson: string, channel = "10.0"): string {
  const doc = JSON.parse(rawJson) as { "releases-index": DotnetIndexChannel[] };
  const entry = doc["releases-index"]?.find((c) => c["channel-version"] === channel);
  if (!entry?.["releases.json"]) {
    throw new Error(`.NET channel ${channel} not found in releases-index.json`);
  }
  return assertHttpsUrl(entry["releases.json"], ".NET releases.json URL");
}

interface DotnetFile {
  name: string;
  rid?: string;
  url: string;
  hash: string;
}

interface DotnetRelease {
  sdk?: { version: string; files?: DotnetFile[] };
  sdks?: Array<{ version: string; files?: DotnetFile[] }>;
}

export function parseDotnetReleasesJson(rawJson: string): {
  version: string;
  tag: string;
  targets: Record<string, ParsedTargetRef>;
} {
  const doc = JSON.parse(rawJson) as {
    "latest-sdk"?: string;
    releases?: DotnetRelease[];
  };
  const latestSdk = doc["latest-sdk"];
  const release = doc.releases?.[0];
  if (!latestSdk || !release) {
    throw new Error("missing latest-sdk or releases[0] in dotnet releases.json");
  }
  const sdk =
    release.sdks?.find((s) => s.version === latestSdk) ??
    (release.sdk?.version === latestSdk ? release.sdk : release.sdk ?? release.sdks?.[0]);
  if (!sdk?.files) {
    throw new Error(`SDK ${latestSdk} files not found in dotnet releases.json`);
  }

  const ridMap = Object.assign(emptyRecord<{ target: string; ext: string }>(), {
    "linux-x64": { target: "linux-x86_64-gnu", ext: ".tar.gz" },
    "linux-musl-x64": { target: "linux-x86_64-musl", ext: ".tar.gz" },
    "linux-arm64": { target: "linux-aarch64-gnu", ext: ".tar.gz" },
    "linux-musl-arm64": { target: "linux-aarch64-musl", ext: ".tar.gz" },
    "osx-x64": { target: "macos-x86_64", ext: ".tar.gz" },
    "osx-arm64": { target: "macos-aarch64", ext: ".tar.gz" },
    "win-x64": { target: "windows-x86_64", ext: ".zip" },
    "win-arm64": { target: "windows-aarch64", ext: ".zip" },
  });

  const targets = emptyRecord<ParsedTargetRef>();
  for (const file of sdk.files) {
    if (!file.rid) continue;
    const mapping = ridMap[file.rid];
    if (!mapping || !file.name.endsWith(mapping.ext)) continue;
    assertHttpsUrl(file.url, `dotnet ${mapping.target} URL`);
    targets[mapping.target] = {
      asset: file.name,
      url: file.url,
      sha512: normalizeSha512(file.hash, `dotnet ${mapping.target}`),
    };
  }
  const version = normalizeSemver(sdk.version, []);
  return { version, tag: `v${sdk.version}`, targets };
}

export function renderUpstreamTs(data: UpstreamManifestData): string {
  const lines: string[] = [
    "// Machine-updated by eng/update-feed.vts. Do not edit checksums by hand.",
    "export const UPSTREAM = {",
    `  version: ${JSON.stringify(data.version)},`,
    `  tag: ${JSON.stringify(data.tag)},`,
    `  updatedAt: ${JSON.stringify(data.updatedAt)},`,
    "  sources: {",
  ];
  for (const key of Object.keys(data.sources).sort()) {
    const src = data.sources[key]!;
    lines.push(`    ${JSON.stringify(key)}: {`);
    lines.push(`      asset: ${JSON.stringify(src.asset)},`);
    if (src.url !== undefined) {
      lines.push(`      url: ${JSON.stringify(src.url)},`);
    }
    lines.push(`      sha256: ${JSON.stringify(src.sha256)},`);
    lines.push(`      provenance: ${JSON.stringify(src.provenance)},`);
    lines.push("    },");
  }
  lines.push("  },");
  lines.push("} as const;");
  lines.push("");
  return lines.join("\n");
}

/** One versioned release in `packages/<shard>/<scope>/<name>/versions.ts`. */
export interface ReleaseRecord {
  readonly tag: string;
  readonly releasedAt: string;
  readonly sources: Readonly<Record<string, UpstreamSourceEntry>>;
}

/** Incoming single release passed to `mergeReleaseHistory`. */
export interface IncomingRelease extends ReleaseRecord {
  readonly version: string;
}

/** Append-only release history stored in `packages/<shard>/<scope>/<name>/versions.ts`. */
export interface PackageReleasesData {
  readonly latest: string;
  readonly latestPin?: string;
  readonly versions: Readonly<Record<string, ReleaseRecord>>;
}

/** Explicit `id=version` pin request parsed from CLI/env input. */
export interface SetLatestSpec {
  readonly id: string;
  readonly version: string;
}

const CANONICAL_TARGET_ORDER: readonly string[] = [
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
];

const CANONICAL_TARGET_RANK = new Map(CANONICAL_TARGET_ORDER.map((key, index) => [key, index]));

/**
 * Canonical target key order used by versions.ts and sourceMatrix: the common
 * Linux/macOS/Windows keys first in a fixed rank, then any other keys
 * lexicographically.
 */
export function sortTargetKeys(keys: Iterable<string>): string[] {
  const unique = Array.from(new Set(keys));
  return unique.sort((a, b) => {
    const rankA = CANONICAL_TARGET_RANK.get(a);
    const rankB = CANONICAL_TARGET_RANK.get(b);
    if (rankA !== undefined || rankB !== undefined) {
      if (rankA === undefined) return 1;
      if (rankB === undefined) return -1;
      return rankA - rankB;
    }
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function sortVersionsAscending(versions: Readonly<Record<string, ReleaseRecord>>): string[] {
  return Object.keys(versions).sort((a, b) => {
    const cmp = compareSemver(a, b);
    if (cmp !== 0 && !Number.isNaN(cmp)) return cmp;
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function canonicalSources(
  sources: Readonly<Record<string, UpstreamSourceEntry>>,
): Record<string, UpstreamSourceEntry> {
  const out = emptyRecord<UpstreamSourceEntry>();
  for (const key of sortTargetKeys(Object.keys(sources))) {
    const src = sources[key]!;
    const entry: UpstreamSourceEntry = {
      asset: src.asset,
      ...(src.url !== undefined ? { url: src.url } : {}),
      sha256: src.sha256,
      provenance: src.provenance,
    };
    out[key] = entry;
  }
  return out;
}

function canonicalRelease(record: ReleaseRecord): ReleaseRecord {
  return {
    tag: record.tag,
    releasedAt: record.releasedAt,
    sources: canonicalSources(record.sources),
  };
}

function canonicalVersions(
  versions: Readonly<Record<string, ReleaseRecord>>,
): Record<string, ReleaseRecord> {
  const out = emptyRecord<ReleaseRecord>();
  for (const version of sortVersionsAscending(versions)) {
    out[version] = canonicalRelease(versions[version]!);
  }
  return out;
}

function sameSources(
  a: Readonly<Record<string, UpstreamSourceEntry>>,
  b: Readonly<Record<string, UpstreamSourceEntry>>,
): boolean {
  const keysA = sortTargetKeys(Object.keys(a));
  const keysB = sortTargetKeys(Object.keys(b));
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const key = keysA[i]!;
    if (key !== keysB[i]) return false;
    const sa = a[key]!;
    const sb = b[key]!;
    if (
      sa.asset !== sb.asset ||
      sa.url !== sb.url ||
      sa.sha256 !== sb.sha256 ||
      sa.provenance !== sb.provenance
    ) {
      return false;
    }
  }
  return true;
}

function highestSemver(versions: Readonly<Record<string, ReleaseRecord>>): string {
  const ordered = sortVersionsAscending(versions);
  const highest = ordered[ordered.length - 1];
  if (highest === undefined) throw new Error("cannot determine latest: release history is empty");
  return highest;
}

/**
 * Append-only release history merge.
 * Preserves every previously tracked version, fails closed on a conflicting
 * re-definition of an existing version unless `forceRefresh` is true, keeps an
 * existing `releasedAt` when the version's tag and sources are identical, and
 * honors an explicit `latestPin` when it points at a tracked version.
 */
export function mergeReleaseHistory(
  existing: PackageReleasesData,
  incoming: IncomingRelease,
  opts: { forceRefresh?: boolean } = {},
): { data: PackageReleasesData; changed: boolean } {
  if (!incoming.version || incoming.version.trim() === "") {
    throw new Error("incoming release requires a non-empty version");
  }
  const versions = emptyRecord<ReleaseRecord>();
  for (const [version, record] of Object.entries(existing.versions)) {
    versions[version] = canonicalRelease(record);
  }
  const existingRecord = hasOwn(existing.versions, incoming.version)
    ? existing.versions[incoming.version]
    : undefined;
  let changed = false;

  if (existingRecord) {
    const sameTagAndSources =
      existingRecord.tag === incoming.tag && sameSources(existingRecord.sources, incoming.sources);
    if (!sameTagAndSources) {
      if (opts.forceRefresh !== true) {
        throw new Error(
          `release history conflict for ${incoming.version}: tag or sources differ (set forceRefresh to overwrite)`,
        );
      }
      versions[incoming.version] = canonicalRelease({
        tag: incoming.tag,
        releasedAt: incoming.releasedAt,
        sources: incoming.sources,
      });
      changed = true;
    } else {
      // Identical release: preserve the original timestamp and do not churn.
      versions[incoming.version] = canonicalRelease(existingRecord);
    }
  } else {
    versions[incoming.version] = canonicalRelease({
      tag: incoming.tag,
      releasedAt: incoming.releasedAt,
      sources: incoming.sources,
    });
    changed = true;
  }

  const pinned =
    existing.latestPin !== undefined && hasOwn(versions, existing.latestPin)
      ? existing.latestPin
      : undefined;
  const latest = pinned ?? highestSemver(versions);
  const next: PackageReleasesData = {
    latest,
    ...(pinned !== undefined ? { latestPin: pinned } : {}),
    versions: canonicalVersions(versions),
  };
  if (existing.latest !== latest) changed = true;
  if ((existing.latestPin ?? undefined) !== pinned) changed = true;
  return { data: next, changed };
}

/**
 * Pin `latest` to an already-tracked version. Fails closed when the version is
 * absent from the append-only history.
 */
export function applyLatestPin(
  existing: PackageReleasesData,
  version: string,
): { data: PackageReleasesData; changed: boolean } {
  if (!hasOwn(existing.versions, version)) {
    throw new Error(`cannot pin latest to untracked version ${JSON.stringify(version)}`);
  }
  const changed = existing.latest !== version || existing.latestPin !== version;
  return {
    data: {
      latest: version,
      latestPin: version,
      versions: canonicalVersions(existing.versions),
    },
    changed,
  };
}

/** Clear any explicit latest pin so `latest` returns to the highest tracked SemVer. */
export function clearLatestPin(
  existing: PackageReleasesData,
): { data: PackageReleasesData; changed: boolean } {
  const latest = highestSemver(existing.versions);
  const changed = existing.latestPin !== undefined || existing.latest !== latest;
  return {
    data: {
      latest,
      versions: canonicalVersions(existing.versions),
    },
    changed,
  };
}

function resolvePackageReference(
  token: string,
  valid: ReadonlySet<string>,
  approvedAliases: Readonly<Record<string, string>> | null | undefined,
  context: string,
): string {
  if (valid.has(token)) return token;
  if (approvedAliases && hasOwn(approvedAliases, token)) {
    const target = approvedAliases[token];
    if (typeof target === "string" && valid.has(target)) return target;
  }
  throw new Error(`unknown package id in ${context}: ${JSON.stringify(token)}`);
}

/**
 * Parse CLI/env package filter lists (comma-separated and/or repeated values),
 * accepting canonical `<scope>/<name>` IDs or approved aliases, deduplicating
 * resolved canonical IDs, and failing closed on unknown entries.
 */
export function parsePackageFilterList(
  raw: string | readonly string[] | null | undefined,
  validIds: readonly string[],
  approvedAliases?: Readonly<Record<string, string>> | null,
): string[] {
  const valid = new Set(validIds);
  const parts = raw === null || raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  const result: string[] = [];
  for (const part of parts) {
    if (typeof part !== "string") {
      throw new Error("package filter values must be strings");
    }
    for (const piece of part.split(",")) {
      const token = piece.trim();
      if (token === "") continue;
      const id = resolvePackageReference(token, valid, approvedAliases, "filter");
      if (!result.includes(id)) result.push(id);
    }
  }
  return result;
}

const STRICT_SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/**
 * Parse `id=version` latest pin specs from comma-separated and/or repeated
 * values, accepting canonical `<scope>/<name>` IDs or approved aliases,
 * validating resolved package IDs, and validating SemVer strings.
 */
export function parseSetLatestSpecs(
  raw: string | readonly string[] | null | undefined,
  validIds: readonly string[],
  approvedAliases?: Readonly<Record<string, string>> | null,
): SetLatestSpec[] {
  const valid = new Set(validIds);
  const parts = raw === null || raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  const specs: SetLatestSpec[] = [];
  const byId = new Map<string, string>();
  for (const part of parts) {
    if (typeof part !== "string") {
      throw new Error("SET_LATEST values must be strings");
    }
    for (const piece of part.split(",")) {
      const token = piece.trim();
      if (token === "") continue;
      const eq = token.indexOf("=");
      if (eq <= 0 || eq === token.length - 1) {
        throw new Error(`invalid set-latest spec ${JSON.stringify(token)}: expected id=version`);
      }
      const rawId = token.slice(0, eq).trim();
      const version = token.slice(eq + 1).trim();
      const id = resolvePackageReference(rawId, valid, approvedAliases, "set-latest spec");
      if (!version || !STRICT_SEMVER_RE.test(version)) {
        throw new Error(`invalid SemVer in set-latest spec for ${id}: ${JSON.stringify(version)}`);
      }
      const previous = byId.get(id);
      if (previous !== undefined) {
        if (previous !== version) {
          throw new Error(`conflicting set-latest versions for ${id}: ${previous} vs ${version}`);
        }
        continue;
      }
      byId.set(id, version);
      specs.push({ id, version });
    }
  }
  return specs;
}

/** Render canonical append-only `versions.ts` source text. */
export function renderVersionsTs(data: PackageReleasesData): string {
  const lines: string[] = [
    "// Machine-updated by eng/update-feed.vts. Do not edit checksums by hand.",
    "export const RELEASES = {",
    `  latest: ${JSON.stringify(data.latest)},`,
  ];
  if (data.latestPin !== undefined) {
    lines.push(`  latestPin: ${JSON.stringify(data.latestPin)},`);
  }
  lines.push("  versions: {");
  for (const version of sortVersionsAscending(data.versions)) {
    const rel = data.versions[version]!;
    lines.push(`    ${JSON.stringify(version)}: {`);
    lines.push(`      tag: ${JSON.stringify(rel.tag)},`);
    lines.push(`      releasedAt: ${JSON.stringify(rel.releasedAt)},`);
    lines.push("      sources: {");
    for (const key of sortTargetKeys(Object.keys(rel.sources))) {
      const src = rel.sources[key]!;
      lines.push(`        ${JSON.stringify(key)}: {`);
      lines.push(`          asset: ${JSON.stringify(src.asset)},`);
      if (src.url !== undefined) {
        lines.push(`          url: ${JSON.stringify(src.url)},`);
      }
      lines.push(`          sha256: ${JSON.stringify(src.sha256)},`);
      lines.push(`          provenance: ${JSON.stringify(src.provenance)},`);
      lines.push("        },");
    }
    lines.push("      },");
    lines.push("    },");
  }
  lines.push("  },");
  lines.push("} as const;");
  lines.push("");
  return lines.join("\n");
}
