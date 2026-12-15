import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "dotnet",
    name: ".NET 10 SDK",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: ".NET 10 LTS SDK and runtime",
    homepage: "https://dotnet.microsoft.com/",
    license: "MIT",
    tags: ["runtime", "dotnet", "csharp", "sdk"],
  },
  demands: {
    network: true,
    env: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, abi: "gnu", url: s["linux-x86_64-gnu"].url, sha256: s["linux-x86_64-gnu"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "dotnet" },
    { os: OS.LINUX, arch: ARCH.X86_64, url: s["linux-x86_64-musl"].url, sha256: s["linux-x86_64-musl"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "dotnet" },
    { os: OS.LINUX, arch: ARCH.AARCH64, abi: "gnu", url: s["linux-aarch64-gnu"].url, sha256: s["linux-aarch64-gnu"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "dotnet" },
    { os: OS.LINUX, arch: ARCH.AARCH64, url: s["linux-aarch64-musl"].url, sha256: s["linux-aarch64-musl"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "dotnet" },
    { os: OS.MACOS, arch: ARCH.X86_64, url: s["macos-x86_64"].url, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "dotnet" },
    { os: OS.MACOS, arch: ARCH.AARCH64, url: s["macos-aarch64"].url, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 0, verifyBin: "dotnet" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, url: s["windows-x86_64"].url, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 0, verifyBin: "dotnet.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, url: s["windows-aarch64"].url, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 0, verifyBin: "dotnet.exe" },
  ],
  install: {
    copyDirs: [
      { src: ".", root: "app", dest: "." },
    ],
    bins: [
      { src: "app:dotnet", os: [OS.LINUX, OS.MACOS] },
      { src: "app:dotnet.exe", os: [OS.WINDOWS] },
    ],
    env: [
      { key: "DOTNET_ROOT", root: "app" },
    ],
    addToPath: [
      { root: "app" },
    ],
  },
});
