import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "gh",
    name: "GitHub CLI",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "GitHub official command-line tool",
    homepage: "https://cli.github.com/",
    license: "MIT",
    tags: ["github", "git", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "cli/cli", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bin/gh" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "cli/cli", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bin/gh" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "cli/cli", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bin/gh" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "cli/cli", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bin/gh" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "cli/cli", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "bin/gh.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "cli/cli", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "bin/gh.exe" },
  ],
  install: {
    bins: [
      { src: "bin/gh", os: [OS.LINUX, OS.MACOS] },
      { src: "bin/gh.exe", os: [OS.WINDOWS] },
    ],
  },
});
