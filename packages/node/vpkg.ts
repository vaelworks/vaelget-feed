import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "node",
    name: "Node.js",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Node.js JavaScript runtime (LTS)",
    homepage: "https://nodejs.org/",
    license: "MIT",
    tags: ["runtime", "javascript", "nodejs", "npm"],
  },
  demands: {
    network: true,
    env: true,
  },
  sources: [
    { os: OS.LINUX, arch: ARCH.X86_64, url: s["linux-x86_64"].url, sha256: s["linux-x86_64"].sha256, format: "tar.xz", stripComponents: 1, allowRelativeSymlinks: true, verifyBin: "bin/node" },
    { os: OS.LINUX, arch: ARCH.AARCH64, url: s["linux-aarch64"].url, sha256: s["linux-aarch64"].sha256, format: "tar.xz", stripComponents: 1, allowRelativeSymlinks: true, verifyBin: "bin/node" },
    { os: OS.MACOS, arch: ARCH.X86_64, url: s["macos-x86_64"].url, sha256: s["macos-x86_64"].sha256, format: "tar.xz", stripComponents: 1, allowRelativeSymlinks: true, verifyBin: "bin/node" },
    { os: OS.MACOS, arch: ARCH.AARCH64, url: s["macos-aarch64"].url, sha256: s["macos-aarch64"].sha256, format: "tar.xz", stripComponents: 1, allowRelativeSymlinks: true, verifyBin: "bin/node" },
    { os: OS.WINDOWS, arch: ARCH.X86_64, url: s["windows-x86_64"].url, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "node.exe" },
    { os: OS.WINDOWS, arch: ARCH.AARCH64, url: s["windows-aarch64"].url, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "node.exe" },
  ],
  install: {
    copyDirs: [
      { src: ".", root: "app", dest: ".", allowRelativeSymlinks: true, os: [OS.LINUX, OS.MACOS] },
      { src: ".", root: "app", dest: ".", os: [OS.WINDOWS] },
    ],
    bins: [
      { src: "app:bin/node", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/npm", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/npx", os: [OS.LINUX, OS.MACOS] },
      { src: "app:node.exe", os: [OS.WINDOWS] },
      { src: "app:npm.cmd", os: [OS.WINDOWS] },
      { src: "app:npx.cmd", os: [OS.WINDOWS] },
    ],
    addToPath: [
      { root: "app", path: "bin", os: [OS.LINUX, OS.MACOS] },
      { root: "app", os: [OS.WINDOWS] },
    ],
  },
});
