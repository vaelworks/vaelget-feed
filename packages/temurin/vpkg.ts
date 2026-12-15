import { ARCH, KIND, OS, defineConfig } from "vaelget:config";
import { UPSTREAM } from "./upstream.ts";

const s = UPSTREAM.sources;

export default defineConfig({
  schemaVersion: 1,
  package: {
    id: "temurin",
    name: "Eclipse Temurin JDK 21",
    version: UPSTREAM.version,
    kind: KIND.EXTERNAL,
    description: "Eclipse Temurin OpenJDK 21 LTS distribution",
    homepage: "https://adoptium.net/",
    license: "GPL-2.0-only WITH Classpath-exception-2.0",
    tags: ["runtime", "java", "jdk", "openjdk", "temurin"],
  },
  demands: {
    network: true,
    env: true,
  },
  // Build conditionally: a platform lagging the anchor release is absent
  // from UPSTREAM.sources (see parseTemurinAssetsJson) and must be omitted.
  sources: [
    ...("linux-x86_64" in s ? [{ os: OS.LINUX, arch: ARCH.X86_64, url: s["linux-x86_64"].url, sha256: s["linux-x86_64"].sha256, format: "tar.gz", stripComponents: 1, allowRelativeSymlinks: true, verifyBin: "bin/java" }] : []),
    ...("linux-aarch64" in s ? [{ os: OS.LINUX, arch: ARCH.AARCH64, url: s["linux-aarch64"].url, sha256: s["linux-aarch64"].sha256, format: "tar.gz", stripComponents: 1, allowRelativeSymlinks: true, verifyBin: "bin/java" }] : []),
    ...("macos-x86_64" in s ? [{ os: OS.MACOS, arch: ARCH.X86_64, url: s["macos-x86_64"].url, sha256: s["macos-x86_64"].sha256, format: "tar.gz", stripComponents: 3, verifyBin: "bin/java" }] : []),
    ...("macos-aarch64" in s ? [{ os: OS.MACOS, arch: ARCH.AARCH64, url: s["macos-aarch64"].url, sha256: s["macos-aarch64"].sha256, format: "tar.gz", stripComponents: 3, verifyBin: "bin/java" }] : []),
    ...("windows-x86_64" in s ? [{ os: OS.WINDOWS, arch: ARCH.X86_64, url: s["windows-x86_64"].url, sha256: s["windows-x86_64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bin/java.exe" }] : []),
    ...("windows-aarch64" in s ? [{ os: OS.WINDOWS, arch: ARCH.AARCH64, url: s["windows-aarch64"].url, sha256: s["windows-aarch64"].sha256, format: "zip", stripComponents: 1, verifyBin: "bin/java.exe" }] : []),
  ],
  install: {
    copyDirs: [
      { src: ".", root: "app", dest: ".", allowRelativeSymlinks: true, os: [OS.LINUX] },
      { src: ".", root: "app", dest: ".", os: [OS.MACOS, OS.WINDOWS] },
    ],
    bins: [
      { src: "app:bin/java", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/javac", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/jar", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/jshell", os: [OS.LINUX, OS.MACOS] },
      { src: "app:bin/java.exe", os: [OS.WINDOWS] },
      { src: "app:bin/javac.exe", os: [OS.WINDOWS] },
      { src: "app:bin/jar.exe", os: [OS.WINDOWS] },
      { src: "app:bin/jshell.exe", os: [OS.WINDOWS] },
    ],
    env: [
      { key: "JAVA_HOME", root: "app" },
    ],
    addToPath: [
      { root: "app", path: "bin" },
    ],
  },
});
