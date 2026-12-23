import { html } from "hono/html";

export function home(products) {
  return html`<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="전북 장수에서 아스콘·순환아스콘, 레미콘, 골재를 생산하고 공급하는 AR의 사업 분야와 건설폐기물 처리 문의를 안내합니다.">
  <link rel="canonical" href="https://www.arcon.kr/">
  <title>AR 에이알 | 건설자재와 자원순환</title>
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/film.css">
  <script defer src="/film.js"></script>
</head>
<body>
  <svg class="symbols" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <symbol id="arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></symbol>
    <symbol id="mark" viewBox="0 0 108 39">
      <path fill="currentColor" d="M0 36 17 1l17 35Z"/>
      <text fill="currentColor" x="38" y="36" font-size="50" letter-spacing="-2" font-weight="bold" font-family="Times New Roman,serif">AR</text>
    </symbol>
  </svg>
  <a class="skip" href="#business">사업 분야로 건너뛰기</a>
  <main>
    <div class="opening" id="top">
      <header class="wrap">
        <a class="brand" href="#top" aria-label="에이알 첫 화면"><svg aria-hidden="true"><use href="#mark"/></svg></a>
        <nav aria-label="주요 메뉴">
          <a href="#business">사업 분야</a><a href="#cycle">자원순환</a><a href="#about">회사 소개</a>
        </nav>
        <a class="inquire" href="#contact">납품·처리 문의 <svg class="arrow up" aria-hidden="true"><use href="#arrow"/></svg></a>
      </header>
      <div class="film">
        <video muted playsinline preload="none" poster="/media/cover.jpg" aria-label="AR 플랜트에서 출하된 아스콘과 레미콘이 도로와 건물에 쓰이는 모습을 보여주는 10초 영상"></video>
      </div>
      <div class="filmbar wrap">
        <div><h1>아스콘 · 레미콘 · 골재</h1><p>AR은 전북 장수에서 건설자재를 생산하고 공급합니다.</p></div>
        <div class="actions"><button id="start">영상 재생</button><button id="sound">소리 켜기</button><a href="#business">사업 분야 보기 ↓</a></div>
      </div>
    </div>

    <section id="business" class="section wrap" aria-labelledby="fields">
      <p class="label">사업 분야</p>
      <h2 id="fields">현장에 공급하는 자재와<br>건설폐기물 처리</h2>
      <div class="products">
        ${products.length ? products.map(product => html`
          <article>
            <img src="/media/${product.image}" loading="lazy" width="640" height="640" alt="${product.alt}">
            <h3>${product.title}</h3>
            <p>${product.description}</p>
            <a href="#${product.contact}">${product.link_text} <svg class="arrow" aria-hidden="true"><use href="#arrow"/></svg></a>
          </article>
        `) : html`<p>사업 분야를 불러오지 못했습니다. <a href="#contact">전화로 문의하기</a></p>`}
      </div>
    </section>

    <section id="cycle" class="band" aria-labelledby="recycle">
      <div class="section wrap split">
        <div><p class="label">자원순환</p>
          <h2 id="recycle">도로에서 걷어낸<br>아스콘은 어디로 갈까요?</h2>
          <a class="replay" href="#contact">건설폐기물 처리 문의 ↓</a>
        </div>
        <ol>
          <li><h3>폐아스콘</h3><p>도로를 보수할 때 낡은 포장면을 걷어내면 폐아스콘이 나옵니다.</p></li>
          <li><h3>순환골재</h3><p>폐아스콘을 잘게 부수고 크기별로 선별해 다시 쓸 수 있는 골재를 만듭니다.</p></li>
          <li><h3>순환아스콘</h3><p>이 골재에 새 골재와 아스팔트 등을 섞어 도로 포장에 쓰는 순환아스콘을 만듭니다.</p></li>
        </ol>
      </div>
    </section>

    <section class="section wrap split" id="about" aria-labelledby="location">
      <div>
        <p class="label">회사 소개</p>
        <h2 id="location">전북 장수에서<br>시작하는 AR의 일</h2>
      </div>
      <div class="intro">
        <p>AR은 전북특별자치도 장수군 장계면에서 건설자재를 생산하고 공급합니다. 도로와 건축 현장에 필요한 자재를 출하하고, 공사 과정에서 나오는 건설폐기물의 중간처리도 맡습니다.</p>
        <address>전북특별자치도 장수군 장계면 육십령로 735-33</address>
      </div>
    </section>

    <section class="contact" id="contact" aria-labelledby="inquiry">
      <div class="section wrap split">
        <div>
          <h2 id="inquiry">납품·처리 문의</h2>
          <a class="phone" href="tel:0633525600">063-352-5600 <svg class="arrow up" aria-hidden="true"><use href="#arrow"/></svg></a>
        </div>
        <div class="prepare">
          <div id="supply"><h3>자재 납품</h3><p>자재 종류와 규격, 물량, 현장 위치, 희망 납품일을 알려주세요.</p></div>
          <div id="waste"><h3>건설폐기물 처리</h3><p>발생 현장, 폐기물 종류, 예상 물량과 반입 희망일을 알려주세요.</p></div>
        </div>
      </div>
    </section>
  </main>
  <footer class="wrap">
    <a class="brand" href="#top" aria-label="에이알 첫 화면"><svg aria-hidden="true"><use href="#mark"/></svg></a>
    <p>시설과 차량은 설명용 3D 모형입니다.</p>
    <a href="#top">맨 위로 <svg class="arrow back" aria-hidden="true"><use href="#arrow"/></svg></a>
  </footer>
</body>
</html>
`;
}
