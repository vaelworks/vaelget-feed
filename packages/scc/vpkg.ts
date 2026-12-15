import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "scc",
    name: "scc",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Sloc, Cloc and Code: fast accurate code counter",
    homepage: "https://github.com/boyter/scc",
    license: "MIT OR Unlicense",
    tags: ["loc", "metrics", "code-counter", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "boyter/scc", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "scc" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "boyter/scc", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "scc" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "boyter/scc", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "scc" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "boyter/scc", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "scc" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "boyter/scc", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "scc.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "boyter/scc", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "scc.exe" },
  ],
  install: {
    bins: [
      { src: "scc", os: [OS.LINUX, OS.MACOS] },
      { src: "scc.exe", os: [OS.WINDOWS] },
    ],
  },
});
