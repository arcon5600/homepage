# AR 회사 소개 홈페이지

## 운영 홈페이지

[www.arcon.kr](https://www.arcon.kr/)은 [2차 시안](landing-v2.html)을 바탕으로 만든 Hono 앱입니다. Cloudflare Worker `arcon-homepage`가 [화면](src/home.js)을 렌더링하고 D1의 `products` 테이블에서 사업 분야를 읽습니다. [품목별 안내](src/products.js)는 D1의 `position`으로 연결합니다. [public](public) 안에 있는 파일만 정적 자산으로 배포합니다.

### 로컬 실행

Node.js 버전은 [.node-version](.node-version)에 맞춥니다.

```sh
npm ci
npm run db:local
npm run dev
```

터미널에 표시된 로컬 주소에서 확인합니다. `npm test`로 DB와 페이지 동작을 검사하고 `npm run build`로 업로드 없이 배포 패키지를 확인합니다.

### 홈페이지 영상

첫 화면에서는 타일 위에 플랜트와 도로, 건물이 차례로 조립됩니다. 첫 화면과 자원순환 영상은 화면에 보이는 동안 무음으로 반복 재생합니다. 사용자가 직접 일시정지하면 다시 재생을 누를 때까지 멈춰 있습니다.

[첫 화면](영상기획-v2/source/render.mjs)과 [자원순환](motion-src/render.mjs) 렌더러는 각각 작업용 사본에서 `node render.mjs --site`로 실행하면 영상 안의 로고를 뺀 결과물을 출력합니다. Chrome과 FFmpeg, three@0.179.1, playwright@1.62.1이 필요합니다.

- 첫 화면의 `AR-storyboard.mp4`, `cover.jpg`를 각각 `public/media/town.mp4`, `public/media/town.jpg`로 복사합니다. 로딩 중에 보여 줄 `town-start.webp`도 `public/media/`에 복사합니다.
- 자원순환의 `AR-motion.mp4`, `poster.jpg`는 각각 `public/media/cycle.mp4`, `public/media/cycle.jpg`로 복사합니다. 네 품목의 JPG 파일은 이름을 유지합니다. 영상 편집 시 [장면 선택 버튼](src/home.js)의 재생 시각도 확인합니다.

### 배포

`arcon5600/homepage`의 `main`에 푸시하면 Cloudflare Workers Builds에서 `npm test`를 통과한 뒤 `npx wrangler deploy`를 실행합니다. DB 변경이 있으면 [migrations](migrations)에 새 SQL 파일을 추가하고 이전 버전에서도 동작하는지 확인한 뒤, 푸시 전에 해당 계정에서 `npx wrangler d1 migrations apply DB --remote`로 반영합니다.

## 기존 HTML 시안

[2차 랜딩페이지](landing-v2.html)에서 10초 브랜드 영상을 볼 수 있습니다. 저장소를 내려받아 폴더 구조를 유지한 채 브라우저로 `landing-v2.html`을 열면 됩니다.

- [2차 기획안](기획안-v2.md) · [장면별 콘티](영상기획-v2/index.html) · [브랜드 영상](영상기획-v2/AR-storyboard.mp4)
- [1차 기획안](기획안.md) · [1차 시안](index.html)

기존 파일 이름을 유지했습니다. 기본 파일인 `index.html`은 1차 시안입니다. 1차 기획서가 참조하는 기존 회사 영상과 ERP 내부 문서 두 건은 이 저장소에 포함되지 않습니다.

## 작업 기록

### 2026-12-23

- **mini** (2026-12-23 21:30): 회사 소개 홈페이지의 1·2차 시안, 기획서, 영상과 제작 파일을 별도 저장소로 분리했습니다.
