import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "starship",
    name: "starship",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Minimal, fast, and customizable shell prompt",
    homepage: "https://starship.rs/",
    license: "ISC",
    tags: ["shell", "prompt", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, abi: "gnu", github: { repo: "starship/starship", tag: UPSTREAM.tag, asset: s["linux-x86_64-gnu"].asset }, sha256: s["linux-x86_64-gnu"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "starship" },
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "starship/starship", tag: UPSTREAM.tag, asset: s["linux-x86_64-musl"].asset }, sha256: s["linux-x86_64-musl"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "starship" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "starship/starship", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "starship" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "starship/starship", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "starship" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "starship/starship", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "starship" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "starship/starship", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "starship.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "starship/starship", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "starship.exe" },
  ],
  install: {
    bins: [
      { src: "starship", os: [OS.LINUX, OS.MACOS] },
      { src: "starship.exe", os: [OS.WINDOWS] },
    ],
  },
});
