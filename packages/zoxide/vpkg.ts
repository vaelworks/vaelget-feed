import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "zoxide",
    name: "zoxide",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Smarter cd command for your terminal",
    homepage: "https://github.com/ajeetdsouza/zoxide",
    license: "MIT",
    tags: ["shell", "navigation", "cd", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "ajeetdsouza/zoxide", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "zoxide" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "ajeetdsouza/zoxide", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "zoxide" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "ajeetdsouza/zoxide", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "zoxide" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "ajeetdsouza/zoxide", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "zoxide" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "ajeetdsouza/zoxide", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "zoxide.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "ajeetdsouza/zoxide", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "zoxide.exe" },
  ],
  install: {
    bins: [
      { src: "zoxide", os: [OS.LINUX, OS.MACOS] },
      { src: "zoxide.exe", os: [OS.WINDOWS] },
    ],
  },
});
