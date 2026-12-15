import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "zig",
    name: "Zig",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Zig systems programming language and toolchain",
    homepage: "https://ziglang.org/",
    license: "MIT",
    tags: ["runtime", "compiler", "systems", "zig"],
  },
  demands: {
    network: true,
    env: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, url: s["linux-x86_64"].url, sha256: s["linux-x86_64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "zig" },
    { os: OS.LINUX, arch: ARCH.AARCH64, url: s["linux-aarch64"].url, sha256: s["linux-aarch64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "zig" },
    { os: OS.MACOS, arch: ARCH.X86_64, url: s["macos-x86_64"].url, sha256: s["macos-x86_64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "zig" },
    { os: OS.MACOS, arch: ARCH.AARCH64, url: s["macos-aarch64"].url, sha256: s["macos-aarch64"].sha256, format: "tar.xz", stripComponents: 1, verifyBin: "zig" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, url: s["windows-x86_64"].url, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "zig.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, url: s["windows-aarch64"].url, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "zig.exe" },
  ],
  install: {
    copyDirs: [
      { src: ".", root: "app", dest: "." },
    ],
    bins: [
      { src: "app:zig", os: [OS.LINUX, OS.MACOS] },
      { src: "app:zig.exe", os: [OS.WINDOWS] },
    ],
    addToPath: [
      { root: "app" },
    ],
  },
});
