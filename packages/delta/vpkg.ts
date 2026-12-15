import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "delta",
    name: "delta",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Syntax-highlighting pager for git, diff, grep, and blame output",
    homepage: "https://dandavison.github.io/delta/",
    license: "MIT",
    tags: ["git", "diff", "pager", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, abi: "gnu", github: { repo: "dandavison/delta", tag: UPSTREAM.tag, asset: s["linux-x86_64-gnu"].asset }, sha256: s["linux-x86_64-gnu"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "delta" },
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "dandavison/delta", tag: UPSTREAM.tag, asset: s["linux-x86_64-musl"].asset }, sha256: s["linux-x86_64-musl"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "delta" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "dandavison/delta", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "delta" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "dandavison/delta", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "delta" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "dandavison/delta", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "delta.exe" },
  ],
  install: {
    bins: [
      { src: "delta", os: [OS.LINUX, OS.MACOS] },
      { src: "delta.exe", os: [OS.WINDOWS] },
    ],
  },
});
