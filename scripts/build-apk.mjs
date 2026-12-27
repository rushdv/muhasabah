import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const root = process.cwd();
const androidDir = path.join(root, "android");
const distDir = path.join(root, "dist");
const wwwDir = path.join(androidDir, "app", "src", "main", "assets", "www");
const keystoreDir = path.join(androidDir, "keystore");
const keystoreFile = path.join(keystoreDir, "muhasabah-release.jks");
const releasesDir = path.join(root, "releases");
const outputApkName = "Muhasabah-v2.0.0.apk";
const prodApiUrl = process.env.PROD_API_URL || "https://muhasabah-node.vercel.app";

function findGradle() {
  const distsDir = path.join(os.homedir(), ".gradle", "wrapper", "dists");
  if (fs.existsSync(distsDir)) {
    const entries = fs.readdirSync(distsDir);
    for (const entry of entries) {
      const candidateRoot = path.join(distsDir, entry);
      if (!fs.statSync(candidateRoot).isDirectory()) continue;
      for (const hash of fs.readdirSync(candidateRoot)) {
        const hashDir = path.join(candidateRoot, hash);
        if (!fs.statSync(hashDir).isDirectory()) continue;
        for (const inner of fs.readdirSync(hashDir)) {
          const bin = path.join(hashDir, inner, "bin", "gradle");
          if (fs.existsSync(bin)) return bin;
        }
      }
    }
  }
  return "gradle";
}

console.log("1) Building production frontend bundle...");
execSync("npx vite build --mode production", {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, VITE_API_URL: prodApiUrl },
});

console.log("2) Syncing dist/ -> android/app/src/main/assets/www/...");
fs.rmSync(wwwDir, { recursive: true, force: true });
fs.mkdirSync(wwwDir, { recursive: true });
fs.cpSync(distDir, wwwDir, { recursive: true });

if (!fs.existsSync(keystoreFile)) {
  console.log("3) Generating release signing keystore (gitignored)...");
  fs.mkdirSync(keystoreDir, { recursive: true });
  const pass = process.env.MUHASABAH_STORE_PASSWORD || "muhasabah2026";
  const alias = process.env.MUHASABAH_KEY_ALIAS || "muhasabah";
  execSync(
    `keytool -genkeypair -v -keystore "${keystoreFile}" -alias "${alias}" -keyalg RSA -keysize 2048 -validity 10000 -storepass "${pass}" -keypass "${pass}" -dname "CN=Muhasabah,OU=App,O=Muhasabah,L=Dhaka,C=BD"`,
    { stdio: "inherit" }
  );
} else {
  console.log("3) Using existing release signing keystore.");
}

const gradleBin = findGradle();
console.log(`4) Building signed release APK with Gradle (${gradleBin})...`);
execSync(`"${gradleBin}" assembleRelease --no-daemon`, {
  cwd: androidDir,
  stdio: "inherit",
  env: {
    ...process.env,
    ANDROID_HOME: process.env.ANDROID_HOME || path.join(os.homedir(), "Android", "Sdk"),
  },
});

const builtApk = path.join(androidDir, "app", "build", "outputs", "apk", "release", "app-release.apk");
if (!fs.existsSync(builtApk)) {
  throw new Error(`Expected APK not found at ${builtApk}`);
}

fs.mkdirSync(releasesDir, { recursive: true });
const releaseApk = path.join(releasesDir, outputApkName);
fs.copyFileSync(builtApk, releaseApk);
console.log(`✅ Signed APK ready: ${releaseApk}`);

// Also copy alongside existing APKs if folder exists
const appArchiveDir = path.resolve(root, "..", "Muhasabah App");
if (fs.existsSync(appArchiveDir)) {
  const archived = path.join(appArchiveDir, outputApkName);
  fs.copyFileSync(builtApk, archived);
  console.log(`✅ Copied APK to archive: ${archived}`);
}
