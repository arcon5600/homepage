import { html } from "hono/html";
import { basicAuth } from "hono/basic-auth";
import { bodyLimit } from "hono/body-limit";
import { guides } from "./products.js";

const kinds = ["현장 사진", "규격서", "인증서", "시험성적서", "납품 사례"];
const photo = kinds[0];
const project = "납품 사례";
const field = (form, key) => (typeof form[key] === "string" ? form[key].trim() : "");
const validProduct = (id) => /^[1-4]$/.test(id) && guides[id];
const limit = (maxSize) => bodyLimit({ maxSize, onError: (c) => c.text("입력 용량을 초과했습니다.", 413) });

export function operator(env) {
  return env.ADMIN_PASSWORD?.length >= 16 && env.INQUIRY_OPERATOR?.trim();
}

function page(title, content) {
  return html`<!doctype html>
    <html lang="ko">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <link rel="stylesheet" href="/site.css" />
        <title>${title} | AR 에이알</title>
      </head>
      <body class="band">
        <main class="wrap office">
          <a class="back" href="/">← 홈페이지</a>
          <h1>${title}</h1>
          ${content}
        </main>
      </body>
    </html>`;
}

export const materialQuery = "SELECT id, product, kind, title FROM materials ORDER BY id DESC";

async function dashboard(c) {
  const db = c.env.DB;
  const { results: products } = await db
    .prepare("SELECT position,title,description FROM products ORDER BY position")
    .all();
  const { results: files } = await db.prepare(materialQuery).all();
  const { results: requests } = await db
    .prepare(
      `SELECT i.*, p.title, datetime(created,'+9 hours') AS received
    FROM inquiries i JOIN products p ON p.position=i.product WHERE created > datetime('now','-30 days')
    ORDER BY handled, id DESC`,
    )
    .all();
  return c.html(
    page(
      "홈페이지 관리",
      html` <nav>
          <a href="#requests">견적 문의</a><a href="#products">제품 정보</a><a href="#files">공개 자료</a>
        </nav>
        <section id="requests">
          <h2>견적 문의 · ${requests.filter((r) => !r.handled).length}건 대기</h2>
          <p>
            ${operator(c.env) ? "접수 시각은 한국 시간입니다. 문의는 접수 후 30일간 표시됩니다." : "운영자 정보가 없어 온라인 접수가 꺼져 있습니다."}
          </p>
          ${requests.map(
            (r) =>
              html`<div class="record">
                <strong>${r.title} · ${r.handled ? "확인 완료" : "접수"}</strong>
                <p>${r.received} · <a class="back" href="tel:${r.phone}">${r.phone}</a></p>
                <p class="message">${r.message}</p>
                ${!r.handled && html`<form method="post" action="/admin/handled/${r.id}"><button class="outline">확인 완료로 표시</button></form>`}
              </div>`,
          )}
        </section>
        <section id="products">
          <h2>제품 정보</h2>
          ${products.map(
            (p) =>
              html`<form method="post" action="/admin/product/${p.position}" class="record editor">
                <label>품목명<input name="title" required maxlength="50" value="${p.title}" /></label>
                <label
                  >소개 문구<textarea name="description" required maxlength="300">${p.description}</textarea>
                </label>
                <button class="primary">변경 사항 공개</button>
              </form>`,
          )}
        </section>
        <section id="files">
          <h2>공개 자료</h2>
          <p>등록하면 바로 공개됩니다. 공개가 허가된 파일만 선택하세요. 파일당 최대 1MB입니다.</p>
          <form class="editor" method="post" action="/admin/material" enctype="multipart/form-data">
            <label
              >사업 분야<select name="product">
                ${products.map((p) => html`<option value="${p.position}">${p.title}</option>`)}
              </select></label
            >
            <label
              >자료 종류<select name="kind">
                ${kinds.map((k) => html`<option>${k}</option>`)}
              </select></label
            >
            <label>자료명 또는 납품 사례 설명<input name="title" maxlength="150" required /></label>
            <label
              >현장 사진은 JPG·PNG·WebP, 문서는 PDF, 납품 사례는 글로만 등록합니다.
              <input type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf"
            /></label>
            <button class="primary">자료 공개</button>
          </form>
          ${files.map(
            (f) =>
              html`<div class="record">
                ${products.find((p) => p.position === f.product)?.title} · ${f.kind}
                <p>
                  ${f.kind === project ? f.title : html`<a class="back" href="/files/${f.id}">${f.title}</a>`}
                </p>
                <form method="post" action="/admin/remove/${f.id}">
                  <label><input type="checkbox" required name="confirm" /> 삭제 확인</label>
                  <button class="outline">삭제</button>
                </form>
              </div>`,
          )}
        </section>`,
    ),
  );
}

function fileType(bytes) {
  const starts = (...prefix) => prefix.every((b, i) => bytes[i] === b);
  if (starts(255, 216, 255)) return "image/jpeg";
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return "image/png";
  if (starts(82, 73, 70, 70) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (starts(37, 80, 68, 70, 45)) return "application/pdf";
}

export function management(app) {
  const protect = async (c, next) => {
    c.header("Cache-Control", "no-store");
    c.header("X-Robots-Tag", "noindex");
    c.header(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
    );
    const url = new URL(c.req.url);
    if (url.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(url.hostname)) return c.notFound();
    if (c.req.method === "POST" && c.req.header("origin") !== url.origin)
      return c.text("허용되지 않은 요청입니다.", 403);
    return next();
  };
  app.use("/quote", protect);
  app.use("/admin/*", protect, async (c, next) => {
    const password = c.env.ADMIN_PASSWORD;
    if (!password || password.length < 16) return c.notFound();
    return basicAuth({ username: "admin", password })(c, next);
  });
  app.get("/admin", dashboard);
  app.post("/admin/product/:id", limit(8192), async (c) => {
    const form = await c.req.parseBody();
    const title = field(form, "title"),
      description = field(form, "description"),
      id = c.req.param("id");
    if (!validProduct(id) || !title || title.length > 50 || !description || description.length > 300)
      return c.text("품목명과 소개 문구를 확인해 주세요.", 400);
    await c.env.DB.prepare("UPDATE products SET title=?,description=? WHERE position=?")
      .bind(title, description, id)
      .run();
    return c.redirect("/admin#products", 303);
  });
  app.post("/admin/material", limit(1060000), async (c) => {
    const form = await c.req.parseBody();
    const title = field(form, "title"),
      kind = field(form, "kind"),
      product = field(form, "product");
    if (!validProduct(product) || !kinds.includes(kind) || !title || title.length > 150)
      return c.text("자료 정보를 확인해 주세요.", 400);
    let mime = null,
      data = null;
    if (kind !== project) {
      if (!form.file?.size || form.file.size > 1048576)
        return c.text("1MB 이하의 파일을 선택해 주세요.", 400);
      data = await form.file.arrayBuffer();
      mime = fileType(new Uint8Array(data));
      if (!mime || (kind === photo ? !mime.startsWith("image/") : mime !== "application/pdf"))
        return c.text("자료 종류와 파일 형식이 맞지 않습니다.", 400);
    } else if (form.file?.size) return c.text("납품 사례에는 파일을 첨부할 수 없습니다.", 400);
    await c.env.DB.prepare("INSERT INTO materials(product,kind,title,mime,data) VALUES(?,?,?,?,?)")
      .bind(product, kind, title, mime, data)
      .run();
    return c.redirect("/admin#files", 303);
  });
  app.post("/admin/remove/:id", limit(1024), async (c) => {
    if ((await c.req.parseBody()).confirm !== "on") return c.text("삭제를 확인해 주세요.", 400);
    await c.env.DB.prepare("DELETE FROM materials WHERE id=?").bind(c.req.param("id")).run();
    return c.redirect("/admin#files", 303);
  });
  app.post("/admin/handled/:id", async (c) => {
    await c.env.DB.prepare("UPDATE inquiries SET handled=1 WHERE id=?").bind(c.req.param("id")).run();
    return c.redirect("/admin#requests", 303);
  });
  app.get("/files/:id", async (c) => {
    const row = await c.env.DB.prepare("SELECT mime,data FROM materials WHERE id=? AND data IS NOT NULL")
      .bind(c.req.param("id"))
      .first();
    if (!row) return c.notFound();
    return new Response(new Uint8Array(row.data), {
      headers: {
        "Content-Type": row.mime,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
        "Content-Disposition":
          row.mime === "application/pdf"
            ? 'attachment; filename="AR-' + c.req.param("id") + '.pdf"'
            : "inline",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  });
  app.post("/quote", limit(16384), async (c) => {
    if (!operator(c.env)) return c.notFound();
    const form = await c.req.parseBody();
    const product = field(form, "product"),
      phone = field(form, "phone").replace(/[ -]/g, ""),
      message = field(form, "message");
    if (
      !validProduct(product) ||
      !/^0\d{8,10}$/.test(phone) ||
      !message ||
      message.length > 1000 ||
      form.consent !== "yes"
    )
      return c.html(
        page(
          "입력 내용을 확인해 주세요",
          html`<p>
            품목, 전화번호, 문의 내용과 개인정보 수집 동의가 필요합니다. 이전 화면으로 돌아가 수정해 주세요.
          </p>`,
        ),
        400,
      );
    const result = await c.env.DB.prepare(
      `INSERT INTO inquiries(product,phone,message) SELECT ?,?,?
      WHERE NOT EXISTS (SELECT 1 FROM inquiries WHERE phone=? AND product=? AND message=? AND created >= datetime('now','-1 minute'))`,
    )
      .bind(product, phone, message, phone, product, message)
      .run();
    if (!result.meta.changes) return c.html(page("이미 접수된 문의입니다", html`<p>1분 이내에 같은 내용이 접수되어 다시 저장하지 않았습니다.</p>`), 429);
    return c.redirect("/quote", 303);
  });
  app.get("/quote", (c) =>
    !operator(c.env) ? c.notFound() : c.html(
      page(
        "견적 문의를 접수했습니다",
        html`<p>
          담당자가 관리 화면에서 문의 내용을 확인할 수 있습니다. 추가 문의는 홈페이지의 대표번호를 이용해 주세요.
        </p>`,
      ),
    ),
  );
}
