import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "shfmt",
    name: "shfmt",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Shell parser, formatter, and interpreter",
    homepage: "https://github.com/mvdan/sh",
    license: "BSD-3-Clause",
    tags: ["shell", "formatter", "lint", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "mvdan/sh", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["linux-x86_64"].asset },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "mvdan/sh", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["linux-aarch64"].asset },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "mvdan/sh", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["macos-x86_64"].asset },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "mvdan/sh", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["macos-aarch64"].asset },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "mvdan/sh", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["windows-x86_64"].asset },
  ],
  install: {
    bins: [
      { src: s["linux-x86_64"].asset, name: "shfmt", os: [OS.LINUX], arch: [ARCH.X86_64] },
      { src: s["linux-aarch64"].asset, name: "shfmt", os: [OS.LINUX], arch: [ARCH.AARCH64] },
      { src: s["macos-x86_64"].asset, name: "shfmt", os: [OS.MACOS], arch: [ARCH.X86_64] },
      { src: s["macos-aarch64"].asset, name: "shfmt", os: [OS.MACOS], arch: [ARCH.AARCH64] },
      { src: s["windows-x86_64"].asset, name: "shfmt.exe", os: [OS.WINDOWS], arch: [ARCH.X86_64] },
    ],
  },
});
