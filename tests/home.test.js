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
  return { db, DB: { prepare: sql => ({ all: () => ({ results: db.prepare(sql).all() }) }) } };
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
