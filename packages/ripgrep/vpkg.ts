import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "ripgrep",
    name: "ripgrep",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Fast line-oriented recursive search tool",
    homepage: "https://github.com/BurntSushi/ripgrep",
    license: "MIT OR Unlicense",
    tags: ["search", "grep", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "BurntSushi/ripgrep", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "rg" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "BurntSushi/ripgrep", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "rg" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "BurntSushi/ripgrep", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "rg" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "BurntSushi/ripgrep", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "rg" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "BurntSushi/ripgrep", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "rg.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "BurntSushi/ripgrep", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "rg.exe" },
  ],
  install: {
    bins: [
      { src: "rg", os: [OS.LINUX, OS.MACOS] },
      { src: "rg.exe", os: [OS.WINDOWS] },
    ],
  },
});
