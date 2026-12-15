import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "watchexec",
    name: "watchexec",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Executes commands in response to file modifications",
    homepage: "https://watchexec.github.io/",
    license: "Apache-2.0",
    tags: ["watch", "filesystem", "automation", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, abi: "gnu", github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["linux-x86_64-gnu"].asset }, sha256: s["linux-x86_64-gnu"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "watchexec" },
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["linux-x86_64-musl"].asset }, sha256: s["linux-x86_64-musl"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "watchexec" },
    { os: OS.LINUX, arch: ARCH.AARCH64, abi: "gnu", github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["linux-aarch64-gnu"].asset }, sha256: s["linux-aarch64-gnu"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "watchexec" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["linux-aarch64-musl"].asset }, sha256: s["linux-aarch64-musl"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "watchexec" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "watchexec" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "watchexec" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "watchexec.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "watchexec/watchexec", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "watchexec.exe" },
  ],
  install: {
    bins: [
      { src: "watchexec", os: [OS.LINUX, OS.MACOS] },
      { src: "watchexec.exe", os: [OS.WINDOWS] },
    ],
  },
});
