import { Hono } from "hono";
import { home } from "./home.js";
import { guides } from "./products.js";

const app = new Hono();

// 정적 파일이 Range 요청에도 200으로 오면 브라우저가 선택한 영상 구간을 직접 보낸다.
app.on("GET", ["/media/town.mp4", "/media/cycle.mp4"], async (c) => {
  const file = await c.env.ASSETS.fetch(c.req.raw);
  if (file.status !== 200 || !file.body) return file;
  const headers = new Headers(file.headers);
  headers.set("Accept-Ranges", "bytes");
  const range = /^bytes=(\d*)-(\d*)$/i.exec(c.req.header("Range") ?? "");
  const validator = c.req.header("If-Range");
  if (!range || (!range[1] && !range[2]) || (validator && validator !== headers.get("ETag"))) {
    return new Response(file.body, { headers });
  }
  // ASSETS 바인딩은 Content-Length를 생략할 수 있다. 두 영상 모두 6MB 이하다.
  const data = await file.arrayBuffer();
  const size = data.byteLength;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(data, start, end - start + 1), { status: 206, headers });
});

app.on("GET", ["/", "/business/:slug"], async (c) => {
  const url = new URL(c.req.url);
  if (url.hostname === "www.arcon.kr" && url.protocol === "http:") {
    url.protocol = "https:";
    return c.redirect(url.href, 301);
  }

  const slug = c.req.param("slug");
  let products;
  try {
    const { results } = await c.env.DB.prepare("SELECT * FROM products ORDER BY position").all();
    products = results.map(row => ({ ...row, guide: guides[row.position] }));
  } catch (error) {
    console.error("사업 분야 조회 실패", error);
    return c.html(home([]), 503);
  }
  const product = slug && products.find(item => item.guide?.slug === slug);
  if (slug && !product) return c.notFound();
  return c.html(home(products, product));
});

export default app;
