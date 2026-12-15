import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "just",
    name: "just",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Handy command runner",
    homepage: "https://just.systems/",
    license: "CC0-1.0",
    tags: ["task-runner", "make", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "casey/just", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "just" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "casey/just", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "just" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "casey/just", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "just" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "casey/just", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "just" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "casey/just", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "just.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "casey/just", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "just.exe" },
  ],
  install: {
    bins: [
      { src: "just", os: [OS.LINUX, OS.MACOS] },
      { src: "just.exe", os: [OS.WINDOWS] },
    ],
  },
});
