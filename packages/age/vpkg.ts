import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "age",
    name: "age",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Simple, modern, and secure file encryption tool",
    homepage: "https://age-encryption.org/",
    license: "BSD-3-Clause",
    tags: ["crypto", "encryption", "security", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "FiloSottile/age", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "age" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "FiloSottile/age", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "age" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "FiloSottile/age", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "age" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "FiloSottile/age", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "age" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "FiloSottile/age", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "age.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "FiloSottile/age", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "age.exe" },
  ],
  install: {
    bins: [
      { src: "age", os: [OS.LINUX, OS.MACOS] },
      { src: "age-keygen", os: [OS.LINUX, OS.MACOS] },
      { src: "age.exe", os: [OS.WINDOWS] },
      { src: "age-keygen.exe", os: [OS.WINDOWS] },
    ],
  },
});
