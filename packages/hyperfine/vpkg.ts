import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "hyperfine",
    name: "hyperfine",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Command-line benchmarking tool",
    homepage: "https://github.com/sharkdp/hyperfine",
    license: "MIT OR Apache-2.0",
    tags: ["benchmark", "performance", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "sharkdp/hyperfine", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "hyperfine" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "sharkdp/hyperfine", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "hyperfine" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "sharkdp/hyperfine", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "hyperfine" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "sharkdp/hyperfine", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "hyperfine" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "sharkdp/hyperfine", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "hyperfine.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "sharkdp/hyperfine", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "hyperfine.exe" },
  ],
  install: {
    bins: [
      { src: "hyperfine", os: [OS.LINUX, OS.MACOS] },
      { src: "hyperfine.exe", os: [OS.WINDOWS] },
    ],
  },
});
