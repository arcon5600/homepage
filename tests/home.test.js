import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import app from "../src/index.js";

function database(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const migration of readdirSync("migrations").sort()) {
    db.exec(readFileSync(`migrations/${migration}`, "utf8"));
  }
  const DB = { prepare(sql) {
    const stmt = db.prepare(sql);
    const bind = (...values) => {
      const args = values.map(v => v instanceof ArrayBuffer ? new Uint8Array(v) : v);
      return { bind, all: () => ({ results: stmt.all(...args) }), first: () => stmt.get(...args), run: () => ({ meta: stmt.run(...args) }) };
    };
    return bind();
  } };
  return { db, DB };
}

test("사업 분야와 문의 링크를 DB에서 읽어 표시한다", async (t) => {
  const { db, DB } = database(t);
  const response = await app.request("/", {}, { DB });
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.equal(body.match(/<article>/g).length, 4);
  assert.equal(body.match(/href="#supply"/g).length, 3);
  assert.match(body, /href="#waste">처리 가능 여부 문의/);
  assert.match(body, /href="tel:0633525600"/);
  db.exec("UPDATE products SET title = '<b>수정</b>' WHERE position = 1");
  assert.match(await (await app.request("/", {}, { DB })).text(), /&lt;b&gt;수정&lt;\/b&gt;/);
  assert.match(await (await app.request("/business/asphalt", {}, { DB })).text(), /&lt;b&gt;수정&lt;\/b&gt;/);
});

test("메뉴와 각 사업 분야의 상세 안내, 문의 대상이 연결된다", async (t) => {
  const { DB } = database(t);
  const home = await (await app.request("/", {}, { DB })).text();
  for (const id of ["business", "cycle", "about", "location", "contact", "waste", "supply"]) {
    assert.ok(home.includes(`id="${id}"`) && home.includes(`#${id}"`));
  }
  for (const slug of ["asphalt", "ready-mix", "aggregate", "waste"]) {
    const path = "/business/" + slug;
    assert.ok(home.includes(`href="${path}"`));
    const response = await app.request(path, {}, { DB });
    assert.equal(response.status, 200);
    const body = await response.text();
    assert.ok(body.includes(`rel="canonical" href="https://www.arcon.kr${path}"`));
    assert.ok(body.includes(`class="primary" href="#${slug === "waste" ? "waste" : "supply"}"`));
    assert.equal(body.match(/<li>/g).length, 3);
    assert.match(body, /<summary>/);
    assert.equal(body.match(/href="\/business\//g).length, 3);
  }
  assert.equal((await app.request("/business/missing", {}, { DB })).status, 404);
});

test("첫 화면 영상은 자동 재생하고 두 영상 모두 무음으로 반복한다", async (t) => {
  const { DB } = database(t);
  const home = await (await app.request("/", {}, { DB })).text();
  const [film, recycling] = home.match(/<video\b[^>]*>/g);
  assert.match(film, /\bautoplay\b/);
  assert.match(film, /src="\/media\/town\.mp4"/);
  assert.match(recycling, /\bcontrols\b/);
  for (const video of [film, recycling]) {
    assert.match(video, /\bmuted\b/);
    assert.match(video, /\bplaysinline\b/);
    assert.match(video, /\bloop\b/);
  }
});

test("영상 탐색 시 정적 파일의 전체 응답을 요청한 바이트 범위로 제한한다", async () => {
  const ASSETS = { fetch: () => new Response("0123456789", { headers: { ETag: '"sample"' } }) };
  const video = headers => app.request("/media/cycle.mp4", { headers }, { ASSETS });
  for (const [range, expected] of [["0-1", "01"], ["3-5", "345"], ["7-", "789"], ["-2", "89"], ["9-26", "9"]]) {
    const response = await video({ Range: "bytes=" + range });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("Content-Range"), `bytes ${expected[0]}-${expected.at(-1)}/10`);
    assert.equal(await response.text(), expected);
  }
  assert.equal((await video({ Range: "bytes=10-" })).status, 416);
  assert.equal((await video({ Range: "bytes=0-1", "If-Range": '"old"' })).status, 200);
  assert.equal(await (await video({})).text(), "0123456789");
});

test("운영 HTTP 요청의 쿼리를 보존해 HTTPS로 이동한다", async () => {
  const response = await app.request("http://www.arcon.kr/?from=ar");
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("location"), "https://www.arcon.kr/?from=ar");
});

test("DB 장애 중에도 회사와 문의 정보를 제공한다", async (t) => {
  t.mock.method(console, "error", () => {});
  const response = await app.request("/", {}, {});
  assert.equal(response.status, 503);
  const body = await response.text();
  assert.match(body, /전화로 문의하기/);
  assert.match(body, /href="tel:0633525600"/);
});

function office(t) {
  const { db, DB } = database(t);
  const env = { DB, ADMIN_PASSWORD: crypto.randomUUID(), INQUIRY_OPERATOR: "테스트" };
  const authorization = "Basic " + btoa("admin:" + env.ADMIN_PASSWORD);
  const request = (path, body, origin = "http://localhost") => app.request(path, {
    headers: { origin, ...(path.startsWith("/admin") && { authorization }) },
    method: body ? "POST" : "GET",
    body: body instanceof FormData || !body ? body : new URLSearchParams(body),
  }, env);
  return { db, env, request };
}

test("관리 설정과 동의가 필요하며 문의는 관리 화면에서만 확인하고 만료 후 삭제한다", async t => {
  const { db, env, request } = office(t);
  assert.equal((await app.request("/admin", {}, env)).status, 401);
  assert.equal((await app.request("/admin", {}, { DB: env.DB })).status, 404);
  assert.equal((await app.request("/admin/material", { method:"POST",headers:{origin:"http://localhost"} }, env)).status, 401);
  assert.doesNotMatch(await (await app.request("/", {}, { DB: env.DB })).text(), /action="\/quote"/);
  const form = { phone:"010-0000-0000", product:"2", message:"<b>테스트</b>" };
  assert.equal((await request("/quote", form)).status, 400);
  form.consent = "yes";
  assert.equal((await request("/quote", form, "https://example.org")).status, 403);
  assert.equal((await request("/quote", form)).status, 303);
  assert.equal((await request("/quote", form)).status, 429);
  assert.doesNotMatch(await (await request("/")).text(), /01000000000/);
  const admin = await request("/admin");
  assert.equal(admin.headers.get("cache-control"), "no-store");
  assert.match(await admin.text(), /&lt;b&gt;테스트&lt;\/b&gt;/);
  assert.equal((await request("/admin/handled/1", {})).status, 303);
  assert.equal(db.prepare("SELECT handled FROM inquiries").get().handled, 1);
  db.exec("UPDATE inquiries SET created = datetime('now','-31 days')");
  await app.scheduled({},env);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM inquiries").get().n, 0);
});

test("품목별 공개 자료 등록과 삭제, 다운로드, 검색 경로를 확인한다", async t => {
  const { request } = office(t);
  const data = new FormData();
  data.set("kind","인증서");
  data.set("product","2");
  data.set("title","시험 문서");
  data.set("file",new Blob(["no"]), "test.pdf");
  assert.equal((await request("/admin/material",data)).status,400);
  data.set("file",new Blob(["%PDF-1.7"]), "test.pdf");
  assert.equal((await request("/admin/material",data)).status,303);
  const pdf = await request("/files/1");
  assert.equal(pdf.headers.get("content-type"),"application/pdf");
  assert.equal(await pdf.text(),"%PDF-1.7");
  assert.match(await (await request("/business/ready-mix")).text(), /시험 문서/);
  assert.doesNotMatch(await (await request("/business/asphalt")).text(), /시험 문서/);
  assert.equal((await request("/admin/remove/1",{})).status,400);
  assert.equal((await request("/admin/remove/1",{confirm:"on"})).status,303);
  assert.equal((await request("/files/1")).status,404);
  assert.match(await (await request("/guides/ready-mix")).text(), /타설량/);
  assert.equal((await (await request("/sitemap.xml")).text()).match(/<loc>/g).length,5);
});

test("자료실 장애가 발생해도 기존 제품 안내와 전화 문의를 유지한다", async t => {
  const { db, request } = office(t);
  t.mock.method(console, "error", () => {});
  db.exec("DROP TABLE materials");
  const response = await request("/business/asphalt");
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /tel:0633525600/);
  assert.doesNotMatch(body, /action="\/quote"/);
});
