import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import app from "../src/index.js";

test("사업 분야와 문의 링크를 DB에서 읽어 표시한다", async () => {
  const db = new DatabaseSync(":memory:");
  for (const migration of readdirSync("migrations").sort()) {
    db.exec(readFileSync(`migrations/${migration}`, "utf8"));
  }
  const DB = {
    prepare: sql => ({ all: () => ({ results: db.prepare(sql).all() }) }),
  };
  const response = await app.request("/", {}, { DB });
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.equal(body.match(/<article>/g).length, 4);
  assert.equal(body.match(/href="#supply"/g).length, 3);
  assert.match(body, /href="#waste">처리 가능 여부 문의/);
  assert.match(body, /href="tel:0633525600"/);
  db.exec("UPDATE products SET title = '<b>수정</b>' WHERE position = 1");
  assert.match(await (await app.request("/", {}, { DB })).text(), /&lt;b&gt;수정&lt;\/b&gt;/);
  db.close();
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
