import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "caddy",
    name: "Caddy",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Fast, multi-platform web server with automatic HTTPS",
    homepage: "https://caddyserver.com/",
    license: "Apache-2.0",
    tags: ["http", "web-server", "tls", "proxy", "cli"],
  },
  demands: {
    network: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, github: { repo: "caddyserver/caddy", tag: UPSTREAM.tag, asset: s["linux-x86_64"].asset }, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "caddy" },
    { os: OS.LINUX, arch: ARCH.AARCH64, github: { repo: "caddyserver/caddy", tag: UPSTREAM.tag, asset: s["linux-aarch64"].asset }, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "caddy" },
    { os: OS.MACOS, arch: ARCH.X86_64, github: { repo: "caddyserver/caddy", tag: UPSTREAM.tag, asset: s["macos-x86_64"].asset }, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "caddy" },
    { os: OS.MACOS, arch: ARCH.AARCH64, github: { repo: "caddyserver/caddy", tag: UPSTREAM.tag, asset: s["macos-aarch64"].asset }, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "caddy" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, github: { repo: "caddyserver/caddy", tag: UPSTREAM.tag, asset: s["windows-x86_64"].asset }, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "caddy.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, github: { repo: "caddyserver/caddy", tag: UPSTREAM.tag, asset: s["windows-aarch64"].asset }, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "caddy.exe" },
  ],
  install: {
    bins: [
      { src: "caddy", os: [OS.LINUX, OS.MACOS] },
      { src: "caddy.exe", os: [OS.WINDOWS] },
    ],
  },
});
