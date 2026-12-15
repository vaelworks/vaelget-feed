import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "shellcheck",
    name: "ShellCheck",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Static analysis tool for shell scripts",
    homepage: "https://www.shellcheck.net/",
    license: "GPL-3.0-or-later",
    tags: ["shell", "lint", "bash", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "koalaman/shellcheck", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "shellcheck" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "koalaman/shellcheck", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "shellcheck" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "koalaman/shellcheck", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "shellcheck" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "koalaman/shellcheck", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "shellcheck" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "koalaman/shellcheck", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "shellcheck.exe" },
  ],
  install: {
    bins: [
      { src: "shellcheck", os: [OS.LINUX, OS.MACOS] },
      { src: "shellcheck.exe", os: [OS.WINDOWS] },
    ],
  },
});
