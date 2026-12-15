import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "go",
    name: "Go",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Go programming language toolchain",
    homepage: "https://go.dev/",
    license: "BSD-3-Clause",
    tags: ["runtime", "compiler", "go", "golang"],
  },
  demands: {
    network: true,
    env: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, url: s["linux-x86_64"].url, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bin/go" },
    { os: OS.LINUX, arch: ARCH.AARCH64, url: s["linux-aarch64"].url, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bin/go" },
    { os: OS.MACOS, arch: ARCH.X86_64, url: s["macos-x86_64"].url, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bin/go" },
    { os: OS.MACOS, arch: ARCH.AARCH64, url: s["macos-aarch64"].url, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 1, verifyBin: "bin/go" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, url: s["windows-x86_64"].url, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bin/go.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, url: s["windows-aarch64"].url, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bin/go.exe" },
  ],
  install: {
    copyDirs: [
      { src: ".", root: "app", dest: "." },
    ],
    bins: [
      { src: "app:bin/go", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/gofmt", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/go.exe", os: [OS.WINDOWS] },
      { src: "app:bin/gofmt.exe", os: [OS.WINDOWS] },
    ],
    env: [
      { key: "GOROOT", root: "app" },
    ],
    addToPath: [
      { root: "app", path: "bin" },
    ],
  },
});
