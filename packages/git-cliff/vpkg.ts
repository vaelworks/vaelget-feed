import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "git-cliff",
    name: "git-cliff",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Highly customizable changelog generator that follows Conventional Commit specifications",
    homepage: "https://git-cliff.org/",
    license: "MIT OR Apache-2.0",
    tags: ["git", "changelog", "release", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, abi: "gnu", github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["linux-x86_64-gnu"].asset }, sha256: s["linux-x86_64-gnu"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "git-cliff" },
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["linux-x86_64-musl"].asset }, sha256: s["linux-x86_64-musl"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "git-cliff" },
    { os: OS.LINUX, arch: ARCH.AARCH64, abi: "gnu", github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["linux-aarch64-gnu"].asset }, sha256: s["linux-aarch64-gnu"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "git-cliff" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["linux-aarch64-musl"].asset }, sha256: s["linux-aarch64-musl"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "git-cliff" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "git-cliff" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "git-cliff" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "git-cliff.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "orhun/git-cliff", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "git-cliff.exe" },
  ],
  install: {
    bins: [
      { src: "git-cliff", os: [OS.LINUX, OS.MACOS] },
      { src: "git-cliff.exe", os: [OS.WINDOWS] },
    ],
  },
});
