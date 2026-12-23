// 작업용 사본에만 three@0.179.1, playwright@1.62.1 설치. 로컬 Chrome과 FFmpeg 필요.
// node render.mjs 실행 시 새 임시 폴더에 MP4와 JPG 5개를 출력한다.
import { chromium } from "playwright";
import { mkdtempSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const out = mkdtempSync(join(tmpdir(), "ar-media-"));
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
    await page.goto("http://ar.localhost/?size=" + size + (process.argv.includes("--site") ? "&site" : ""));
    await page.waitForFunction(() => typeof window.frame === "function");
  };
  const pixels = async (key) => {
    const data = await page.evaluate(
      (k) => (typeof k === "number" ? window.frame(k) : window.detail(k)),
      key,
    );
    return Buffer.from(data.split(",")[1], "base64");
  };
  await load(640);
  for (const key of ["mix", "gravel", "plant", "surface"]) {
    writeFileSync(join(out, key + ".jpg"), await pixels(key));
  }
  await load(960);
  writeFileSync(join(out, "poster.jpg"), await pixels(0));
  await load(1280);
  const fps = 24;
  const encoder = spawn(
    "ffmpeg",
    [
      "-v",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      String(fps),
      "-i",
      "-",
      "-vf",
      "scale=960:960:flags=lanczos",
      "-pix_fmt",
      "yuv420p",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "23",
      "-movflags",
      "+faststart",
      "-an",
      join(out, "AR-motion.mp4"),
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  await once(encoder, "spawn");
  const done = once(encoder, "close");
  for (let i = 0; i < 20 * fps; i++) {
    if (!encoder.stdin.write(await pixels(i / fps))) await once(encoder.stdin, "drain");
  }
  encoder.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error("FFmpeg failed (" + code + ")");
  console.log(out);
} finally {
  await browser.close();
}
