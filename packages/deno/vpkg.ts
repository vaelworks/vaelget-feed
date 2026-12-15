import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "deno",
    name: "Deno",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Secure JavaScript and TypeScript runtime",
    homepage: "https://deno.com/",
    license: "MIT",
    tags: ["runtime", "javascript", "typescript", "deno"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "denoland/deno", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "deno" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "denoland/deno", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "deno" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "denoland/deno", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "deno" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "denoland/deno", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "deno" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "denoland/deno", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "deno.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "denoland/deno", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "deno.exe" },
  ],
  install: {
    bins: [
      { src: "deno", os: [OS.LINUX, OS.MACOS] },
      { src: "deno.exe", os: [OS.WINDOWS] },
    ],
  },
});
