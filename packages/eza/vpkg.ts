import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "eza",
    name: "eza",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Modern replacement for ls",
    homepage: "https://eza.rocks/",
    license: "MIT",
    tags: ["ls", "filesystem", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, abi: "gnu", github: { repo: "eza-community/eza", tag: UPSTREAM.tag, asset: s["linux-x86_64-gnu"].asset }, sha256: s["linux-x86_64-gnu"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "eza" },
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "eza-community/eza", tag: UPSTREAM.tag, asset: s["linux-x86_64-musl"].asset }, sha256: s["linux-x86_64-musl"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "eza" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "eza-community/eza", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "eza" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "eza-community/eza", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "eza.exe" },
  ],
  install: {
    bins: [
      { src: "eza", os: [OS.LINUX] },
      { src: "eza.exe", os: [OS.WINDOWS] },
    ],
  },
});
