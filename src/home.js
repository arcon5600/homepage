import { html } from "hono/html";

const address = "전북특별자치도 장수군 장계면 육십령로 735-33";
const phone = "063-352-5600";
const tel = "tel:" + phone.replaceAll("-", "");
const icon = name => html`<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;

const symbols = html`
  <svg class="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <symbol id="arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></symbol>
    <symbol id="out" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></symbol>
    <symbol id="down" viewBox="0 0 24 24"><path d="M12 3v17m-7-7 7 7 7-7"/></symbol>
    <symbol id="up" viewBox="0 0 24 24"><path d="M12 21V4m-7 7 7-7 7 7"/></symbol>
    <symbol id="receiver" viewBox="0 0 24 24"><path d="M7 3H4a2 2 0 0 0-2 2c.8 8.9 8.1 16.2 17 17a2 2 0 0 0 2-2v-3a2 2 0 0 0-1.6-2l-3.5-.8a2 2 0 0 0-1.8.5L12.7 16a16 16 0 0 1-5-5L9 9.6a2 2 0 0 0 .5-1.8l-.6-3.2A2 2 0 0 0 7 3Z"/></symbol>
    <symbol id="pin" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></symbol>
    <symbol id="copy" viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/></symbol>
    <symbol id="play" viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5Z" fill="currentColor"/></symbol>
    <symbol id="pause" viewBox="0 0 24 24"><path stroke-width="4" d="M8 5v14m8-14v14"/></symbol>
    <symbol id="replay" viewBox="0 0 24 24"><path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/></symbol>
    <symbol id="mute" viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2Zm14 1 5 5m0-5-5 5"/></symbol>
    <symbol id="volume" viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2Zm14-1q3 4 0 8m3-11q5 7 0 14"/></symbol>
  </svg>`;

function header(detail) {
  return html`
    <a class="skip" href="#main">본문으로 건너뛰기</a>
    <header>
      <div class="wrap bar">
        <a class="brand" href="/#top" aria-label="에이알 첫 화면">
          <svg aria-hidden="true" viewBox="0 0 108 39" fill="currentColor">
            <path d="M0 36 17 1l17 35Z"/>
            <text x="38" y="36" font-size="50" letter-spacing="-2" font-weight="bold" font-family="Times New Roman,serif">AR</text>
          </svg>
        </a>
        <nav aria-label="주요 메뉴">
          <a href="/#business"${detail ? html` aria-current="location"` : ""}>사업 분야</a>
          <a href="/#cycle">자원순환</a>
          <a href="/#about">회사 소개</a>
          <a href="/#location">오시는 길</a>
        </nav>
        <a class="inquire" href="#contact">${icon("receiver")}납품·처리 문의</a>
      </div>
    </header>`;
}

const hero = html`
  <section class="hero" aria-labelledby="title">
    <div class="wrap stage">
      <div class="lead">
        <p class="label">건설자재 · 자원순환</p>
        <h1 id="title">길과 건물의<br><em>재료</em>를 만듭니다.</h1>
        <p class="summary">전북 장수에서 아스콘·레미콘·골재를 생산해<br>도로와 건축 현장에 공급합니다.</p>
        <a class="primary" href="#business">사업 분야 보기 ${icon("down")}</a>
      </div>
      <div class="town">
        <video id="film" autoplay muted loop playsinline src="/media/town.mp4" poster="/media/town-start.webp" width="1600" height="900" aria-label="타일 위에 플랜트가 조립되고 트럭이 자재를 운반하며 도로와 건물이 완성되는 10초 모형 영상"></video>
      </div>
      <div class="player" hidden>
        <button id="start" aria-label="영상 재생">${icon("play")}</button>
        <progress max="10" value="0" aria-label="영상 진행 시간"></progress>
        <span class="time">00:00</span>
        <button id="sound" aria-label="소리 켜기">${icon("mute")}</button>
      </div>
    </div>
  </section>`;

function business(products) {
  return html`
    <section id="business" class="wrap section" aria-labelledby="fields">
      <h2 id="fields">사업 분야</h2>
      <div class="products">
        ${products.length ? products.map(item => html`
          <article>
            <div class="image"><img src="/media/${item.image}" width="640" height="640" loading="lazy" alt="${item.alt}"></div>
            <h3>${item.guide ? html`<a href="/business/${item.guide.slug}">${item.title} ${icon("arrow")}</a>` : item.title}</h3>
            <p>${item.description}</p>
            <a class="text-link" href="#${item.contact}">${item.link_text} ${icon("down")}</a>
          </article>`) : html`<p>사업 분야를 불러오지 못했습니다. <a class="text-link" href="#contact">전화로 문의하기</a></p>`}
      </div>
      <div class="links"><a class="outline" href="#facilities">생산시설 보기</a>${products.length > 0 && html`<a class="outline" href="#library">제품 자료실</a>`}</div>
  </section>`;
}

const cycle = html`
  <section id="cycle" class="section band" aria-labelledby="recycle">
    <div class="wrap process">
      <div>
        <p class="label">자원순환</p>
        <h2 id="recycle">도로에서 걷어낸 아스콘은<br>어디로 갈까요?</h2>
        <ol class="steps">
          <li><h3>폐아스콘 수거</h3><p>도로를 보수할 때 낡은 포장층을 걷어냅니다. 이때 나온 폐아스콘이 다시 쓸 재료가 됩니다.</p></li>
          <li><h3>파쇄와 선별</h3><p>폐아스콘을 잘게 부수고 크기별로 골라내면 도로 포장에 다시 쓸 수 있는 순환골재가 됩니다.</p></li>
          <li><h3>순환아스콘 생산</h3><p>순환골재에 새 골재와 아스팔트 등을 섞어 순환아스콘을 만듭니다. 이렇게 만든 자재로 다시 도로를 포장합니다.</p></li>
        </ol>
        <a class="text-link" href="#waste">건설폐기물 처리 문의 ${icon("down")}</a>
      </div>
      <div class="reel">
        <video id="recycling" width="960" height="960" muted loop playsinline controls preload="none" poster="/media/cycle.jpg" src="/media/cycle.mp4" aria-label="폐아스콘이 새 포장재가 되는 과정을 보여주는 20초 무음 모형 영상"></video>
        <div class="chapters" role="group" aria-label="자원순환 영상 장면 선택" hidden>
          <button data-time="0">수거</button>
          <button data-time="3.3">파쇄·선별</button>
          <button data-time="10.4">재포장</button>
        </div>
        <p role="status"></p>
      </div>
    </div>
  </section>`;

const facilities = html`
  <section id="facilities" class="wrap facility" aria-labelledby="plant-title">
    <img src="/media/plant.jpg" loading="lazy" width="640" height="640" alt="골재와 저장 설비를 보여 주는 플랜트 모형">
    <div>
      <p class="label">장수 사업장</p>
      <h2 id="plant-title">생산시설과 공정</h2>
      <dl>
        <dt>골재 생산·선별</dt><dd>골재를 용도에 맞는 크기로 나눕니다. 폐아스콘을 파쇄하고 선별한 순환골재도 포장재의 원료로 씁니다.</dd>
        <dt>아스콘 플랜트</dt><dd>골재와 아스팔트를 섞어 도로 포장재를 만듭니다. 순환아스콘에는 순환골재를 함께 넣습니다.</dd>
        <dt>레미콘 생산·출하</dt><dd>시멘트와 물, 골재를 현장 규격에 맞게 배합한 뒤 믹서트럭으로 타설 현장까지 운반합니다.</dd>
      </dl>
    </div>
  </section>`;

function library(products, files) {
  if (!products.length) return "";
  const photos = files.filter(f => f.kind === "현장 사진");
  return html`
    ${photos.length > 0 && html`<section class="wrap gallery" aria-label="현장 사진">
      ${photos.map(f => html`<figure><img src="/files/${f.id}" loading="lazy" alt="${f.title}"><figcaption>${f.title}</figcaption></figure>`)}
    </section>`}
    <section class="wrap library" id="library" aria-labelledby="downloads">
      <h2 id="downloads">제품 자료실</h2>
      <p>품목별로 문의 전에 확인할 사항을 내려받을 수 있습니다.</p>
      ${products.filter(p => p.guide).map(p => {
        const items = files.filter(f => f.product === p.position);
        return html`<div class="resource"><h3>${p.title}</h3><div>
          <a class="text-link" href="/guides/${p.guide.slug}" download>문의 준비 안내 · TXT ${icon("down")}</a>
          ${items.filter(f => !["현장 사진","납품 사례"].includes(f.kind)).map(f => html`
            <a class="text-link" href="/files/${f.id}" download>${f.kind} · ${f.title} · PDF ${icon("down")}</a>`)}
          ${items.filter(f => f.kind === "납품 사례").map(f => html`<p><strong>납품 사례</strong> · ${f.title}</p>`)}
        </div></div>`;
      })}
    </section>`;
}

function quote(products, product, operator) {
  return html`<section class="wrap section quote" id="estimate">
    <div><p class="label">온라인 문의</p><h2>견적 문의</h2>
      <p class="summary">현장에 필요한 자재나 처리할 폐기물에 대해 알려주세요.</p></div>
    <form method="post" action="/quote" class="editor">
      <label>사업 분야<select name="product" required>
        <option value="">품목을 선택해 주세요</option>
        ${products.map(p => html`<option value="${p.position}"${p === product ? html` selected` : ""}>${p.title}</option>`)}
      </select></label>
      <label>연락처<input type="tel" autocomplete="tel" name="phone" maxlength="13" pattern="0[0-9 \\-]{8,12}" placeholder="010-0000-0000" required></label>
      <label>문의 내용<textarea name="message" rows="5" maxlength="1000" placeholder="현장 지역, 품목과 규격, 예상 물량, 희망 일정을 적어 주세요." required></textarea></label>
      <p>${operator}에서는 견적 상담을 위해 연락처와 문의 내용을 수집합니다. 접수 후 30일이 지나면 1시간 이내에 삭제합니다. 동의하지 않으면 온라인 접수가 제한되며 전화로 문의하실 수 있습니다.</p>
      <label><input type="checkbox" name="consent" value="yes" required> 개인정보 수집 및 이용에 동의합니다.</label>
      <button class="primary">견적 문의 보내기 ${icon("arrow")}</button>
    </form>
  </section>`;
}

const company = html`
  <section id="about" class="wrap section company" aria-labelledby="intro">
    <div>
      <p class="label">회사 소개</p>
      <h2 id="intro">전북 장수의<br>건설자재 기업, 에이알</h2>
    </div>
    <div class="story">
      <p>에이알은 전북특별자치도 장수군 장계면에 생산 거점을 두고 있습니다. 도로를 포장할 때 쓰는 아스콘, 건물의 기초와 구조물을 만드는 레미콘, 건설 현장에 필요한 골재를 생산하고 공급합니다.</p>
      <p>공사 현장에서 나온 건설폐기물의 중간처리도 맡고 있습니다. 특히 도로에서 걷어낸 폐아스콘은 순환골재로 가공해 새 포장재의 원료로 활용합니다.</p>
    </div>
  </section>
  ${facilities}
  <section id="location" class="wrap location" aria-labelledby="directions">
    <div>
      <h2 id="directions">${icon("pin")}장수 사업장 오시는 길</h2>
      <address>${address}</address>
      <div class="links">
        <a class="primary" href="https://map.naver.com/p/search/${encodeURIComponent(address)}" target="_blank" rel="noopener noreferrer" aria-label="네이버 지도에서 보기 (새 창)">네이버 지도 ${icon("out")}</a>
        <button class="outline" id="copy-address" hidden>주소 복사 ${icon("copy")}</button>
      </div>
      <span role="status"></span>
    </div>
    <img src="/landscape.svg" loading="lazy" width="790" height="304" alt="">
  </section>`;

function detail(item, products) {
  const guide = item.guide;
  return html`
    <div class="band">
      <div class="wrap feature">
        <div>
          <a href="/#business" class="back">${icon("arrow")}사업 분야</a>
          <h1>${item.title}</h1>
          <p class="summary">${item.description}</p>
          <a class="primary" href="#${item.contact}">${item.link_text} ${icon("down")}</a>
        </div>
        <img width="640" height="640" src="/media/${item.image}" alt="${item.alt}">
      </div>
    </div>
    <section class="wrap section guide" aria-labelledby="use">
      <div>
        <p class="label">${guide.use}</p>
        <h2 id="use">${guide.heading}</h2>
        <p>${guide.text}</p>
        ${guide.slug === "waste" || guide.slug === "asphalt" ? html`<a href="/#cycle" class="text-link">자원순환 과정 보기 ${icon("arrow")}</a>` : ""}
      </div>
      <div>
        <h2>문의 전 확인 사항</h2>
        <ol class="steps">
          ${guide.checklist.map(([name, text]) => html`<li><h3>${name}</h3><p>${text}</p></li>`)}
        </ol>
      </div>
      <details>
        <summary>${guide.question}</summary>
        <p>${guide.answer}</p>
      </details>
      <nav aria-label="다른 사업 분야">
        ${products.filter(row => row.guide && row !== item).map(row => html`<a href="/business/${row.guide.slug}">${row.title} ${icon("arrow")}</a>`)}
      </nav>
    </section>`;
}

const contact = online => html`
  <section class="contact" id="contact" aria-labelledby="inquiry">
    <div class="section wrap">
      <div>
        <h2 id="inquiry">납품·처리 문의</h2>
        <a class="phone" href="${tel}">${phone} ${icon("out")}</a>
        <button class="copy-phone" id="copy-phone" hidden>${icon("copy")}전화번호 복사</button>
        <span role="status"></span>
        ${online && html`<a class="outline estimate-link" href="#estimate">온라인 견적 문의 ${icon("down")}</a>`}
      </div>
      <div class="prepare">
        <div id="supply">
          <h3>자재 납품</h3>
          <p>자재 종류와 규격, 물량, 현장 위치, 희망 납품일을 알려주세요. 레미콘은 타설 시작 시각도 함께 말씀해 주세요.</p>
        </div>
        <div id="waste">
          <h3>건설폐기물 처리</h3>
          <p>발생 현장과 폐기물 종류, 혼합 상태, 예상 물량과 반입 희망일을 알려주세요. 출발 전에 반입 가능 여부를 확인해 주세요.</p>
        </div>
      </div>
    </div>
  </section>`;

export function home(products, product, files = [], operator = "") {
  const title = product ? product.title + " | AR 에이알" : "AR 에이알 | 건설자재와 자원순환";
  const description = product?.description ?? "전북 장수에서 아스콘·순환아스콘, 레미콘, 골재를 생산하고 공급하는 에이알의 사업 분야와 건설폐기물 처리 문의를 안내합니다.";
  const url = "https://www.arcon.kr/" + (product ? "business/" + product.guide.slug : "");
  return html`<!doctype html>
<html lang="ko" id="top">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="https://www.arcon.kr/media/${product?.image ?? "town.jpg"}">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"AR 에이알","url":"https://www.arcon.kr/","telephone":"${phone}","address":"${address}"}</script>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="preload" href="/fonts/Pretendard-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/site.css">
  <script defer src="/site.js"></script>
</head>
<body>
  ${symbols}
  ${header(product)}
  <main id="main">
    ${product ? detail(product, products) : html`${hero}${business(products)}${cycle}${company}`}
    ${library(product ? [product] : products, product ? files.filter(f => f.product === product.position) : files)}
    ${contact(Boolean(operator))}
    ${operator && quote(products, product, operator)}
  </main>
  <footer class="wrap">
    <div><strong>에이알</strong><address>${address}</address></div>
    <p>시설과 차량은 설명용 3D 모형입니다.</p>
    <a href="#top">맨 위로 ${icon("up")}</a>
  </footer>
</body>
</html>`;
}
