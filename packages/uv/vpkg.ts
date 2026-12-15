import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "uv",
    name: "uv",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Extremely fast Python package and project manager",
    homepage: "https://docs.astral.sh/uv/",
    license: "MIT OR Apache-2.0",
    tags: ["runtime", "python", "package-manager", "uv"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, abi: "gnu", github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["linux-x86_64-gnu"].asset }, sha256: s["linux-x86_64-gnu"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "uv" },
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["linux-x86_64-musl"].asset }, sha256: s["linux-x86_64-musl"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "uv" },
    { os: OS.LINUX, arch: ARCH.AARCH64, abi: "gnu", github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["linux-aarch64-gnu"].asset }, sha256: s["linux-aarch64-gnu"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "uv" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["linux-aarch64-musl"].asset }, sha256: s["linux-aarch64-musl"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "uv" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "uv" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "uv" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "uv.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "astral-sh/uv", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "uv.exe" },
  ],
  install: {
    bins: [
      { src: "uv", os: [OS.LINUX, OS.MACOS] },
      { src: "uvx", os: [OS.LINUX, OS.MACOS] },
      { src: "uv.exe", os: [OS.WINDOWS] },
      { src: "uvx.exe", os: [OS.WINDOWS] },
      { src: "uvw.exe", os: [OS.WINDOWS] },
    ],
  },
});
