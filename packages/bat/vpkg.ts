import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "bat",
    name: "bat",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Cat clone with syntax highlighting and Git integration",
    homepage: "https://github.com/sharkdp/bat",
    license: "MIT OR Apache-2.0",
    tags: ["cat", "pager", "highlighting", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "sharkdp/bat", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bat" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "sharkdp/bat", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bat" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "sharkdp/bat", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bat" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "sharkdp/bat", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bat" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "sharkdp/bat", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bat.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "sharkdp/bat", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bat.exe" },
  ],
  install: {
    bins: [
      { src: "bat", os: [OS.LINUX, OS.MACOS] },
      { src: "bat.exe", os: [OS.WINDOWS] },
    ],
  },
});
