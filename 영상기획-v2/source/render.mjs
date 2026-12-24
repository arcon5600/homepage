import { chromium } from "playwright";
import { mkdtempSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const out = mkdtempSync(join(tmpdir(), "ar-media-"));
const site = process.argv.includes("--site");
const three = import.meta.resolve("three");
const files = {
  "/three.module.js": three,
  "/three.core.js": new URL("three.core.js", three),
  "/RoundedBoxGeometry.js": import.meta.resolve("three/addons/geometries/RoundedBoxGeometry.js"),
  "/scene.js": new URL("scene.js", import.meta.url),
};
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.on("pageerror", console.error);
  // 파일은 브라우저 내부에서만 연결한다.
  await page.route("**/*", (route) => {
    const name = new URL(route.request().url()).pathname;
    if (name === "/")
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><meta charset="utf-8">
      <script type="importmap">{"imports":{"three":"/three.module.js","three/addons/geometries/":"/"}}</script>
      <script type="module" src="/scene.js"></script>`,
      });
    if (!Object.hasOwn(files, name)) return route.abort();
    return route.fulfill({ path: fileURLToPath(files[name]), contentType: "text/javascript" });
  });
  const load = async (size) => {
    await page.goto("http://ar.localhost/?size=" + size + (site ? "&site" : ""));
    await page.waitForFunction(() => typeof window.frame === "function");
  };
  const pixels = async (key) => {
    const data = await page.evaluate((k) => window.frame(k), key);
    return Buffer.from(data.split(",")[1], "base64");
  };
  const saveWebp = async (name, time) => {
    const data = await page.evaluate((t) => {
      window.frame(t);
      return document.querySelector("canvas").toDataURL("image/webp", 0.89);
    }, time);
    writeFileSync(join(out, name), Buffer.from(data.split(",")[1], "base64"));
  };
  await load(2048);
  await saveWebp("town.webp", 7.72);
  await load(1600);
  writeFileSync(join(out, "cover.jpg"), await pixels(site ? 8.35 : 9.75));
  if (site) await saveWebp("town-start.webp", 0);
  const { soundtrack } = await import("./sound.mjs");
  writeFileSync(join(out, "timing.pcm"), soundtrack());
  const encoder = spawn(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      "30",
      "-i",
      "-",
      "-f",
      "s16le",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-i",
      join(out, "timing.pcm"),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      site ? "22" : "17",
      "-preset",
      "medium",
      "-af",
      "loudnorm=I=-18:TP=-2:LRA=9",
      "-ar",
      "48000",
      "-c:a",
      "aac",
      "-b:a",
      "160k",
      "-movflags",
      "+faststart",
      join(out, "AR-storyboard.mp4"),
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  await once(encoder, "spawn");
  const done = once(encoder, "close");
  for (let i = 0; i < 300; i++) {
    if (!encoder.stdin.write(await pixels(i / 30))) await once(encoder.stdin, "drain");
  }
  encoder.stdin.end();
  if ((await done)[0]) throw new Error("FFmpeg failed");
  console.log(out);
} finally {
  await browser.close();
}
