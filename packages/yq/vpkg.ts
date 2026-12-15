import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "yq",
    name: "yq",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Portable command-line YAML, JSON, XML, and TOML processor",
    homepage: "https://mikefarah.gitbook.io/yq/",
    license: "MIT",
    tags: ["yaml", "json", "toml", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "mikefarah/yq", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["linux-x86_64"].asset },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "mikefarah/yq", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["linux-aarch64"].asset },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "mikefarah/yq", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["macos-x86_64"].asset },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "mikefarah/yq", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["macos-aarch64"].asset },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "mikefarah/yq", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["windows-x86_64"].asset },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "mikefarah/yq", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "raw", stripComponents: 0, verifyBin: s["windows-aarch64"].asset },
  ],
  install: {
    bins: [
      { src: s["linux-x86_64"].asset, name: "yq", os: [OS.LINUX], arch: [ARCH.X86_64] },
      { src: s["linux-aarch64"].asset, name: "yq", os: [OS.LINUX], arch: [ARCH.AARCH64] },
      { src: s["macos-x86_64"].asset, name: "yq", os: [OS.MACOS], arch: [ARCH.X86_64] },
      { src: s["macos-aarch64"].asset, name: "yq", os: [OS.MACOS], arch: [ARCH.AARCH64] },
      { src: s["windows-x86_64"].asset, name: "yq.exe", os: [OS.WINDOWS], arch: [ARCH.X86_64] },
      { src: s["windows-aarch64"].asset, name: "yq.exe", os: [OS.WINDOWS], arch: [ARCH.AARCH64] },
    ],
  },
});
