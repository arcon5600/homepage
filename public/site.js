const film = document.querySelector("#film");
const recycling = document.querySelector("#recycling");

function showIcon(button, icon, label) {
  button.querySelector("use").setAttribute("href", "#" + icon);
  button.setAttribute("aria-label", label);
  button.title = label;
}

if (film) {
  const player = document.querySelector(".player");
  const start = document.querySelector("#start");
  const sound = document.querySelector("#sound");
  const progress = player.querySelector("progress");
  const time = player.querySelector(".time");

  function reflect() {
    if (film.ended) showIcon(start, "replay", "다시 보기");
    else if (film.paused) showIcon(start, "play", film.currentTime ? "이어 보기" : "영상 재생");
    else showIcon(start, "pause", "일시정지");
  }

  function play() {
    film.play().catch(reflect);
  }

  start.onclick = () => film.paused ? play() : film.pause();
  sound.onclick = () => {
    film.muted = !film.muted;
    if (film.muted) showIcon(sound, "mute", "소리 켜기");
    else {
      showIcon(sound, "volume", "소리 끄기");
      if (film.paused) play();
    }
  };
  film.onplay = film.onpause = film.onended = reflect;
  film.ontimeupdate = () => {
    progress.value = film.currentTime;
    time.textContent = "00:" + String(Math.floor(film.currentTime)).padStart(2, "0");
  };
  film.onerror = () => {
    player.hidden = true;
    const poster = new Image();
    poster.src = "/media/town.jpg";
    poster.alt = film.getAttribute("aria-label");
    film.replaceWith(poster);
  };
  player.hidden = false;
  reflect();
  if (film.error) film.onerror();

  const chapters = document.querySelector(".chapters");
  const notice = document.querySelector(".reel [role=status]");
  const buttons = [...chapters.querySelectorAll("button")];
  chapters.hidden = false;
  async function playRecycling(time) {
    notice.textContent = "";
    try {
      await recycling.play();
      if (time !== undefined) recycling.currentTime = time;
    } catch (error) {
      if (!recycling.error && error.name !== "AbortError") notice.textContent = "영상의 재생 버튼을 눌러 주세요.";
    }
  }
  for (const button of buttons) button.onclick = () => playRecycling(Number(button.dataset.time));
  recycling.ontimeupdate = () => {
    const active = buttons.findLast(button => recycling.currentTime >= Number(button.dataset.time));
    for (const button of buttons) {
      if (button === active) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
  };
  recycling.onerror = () => {
    chapters.hidden = true;
    notice.textContent = "영상을 불러오지 못했습니다. 위의 단계별 설명을 참고해 주세요.";
  };

  const header = document.querySelector("header");
  const topInset = getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0;
  for (const video of [film, recycling]) {
    let inView = false;
    let pausedByUser = false;
    function syncPlayback() {
      if (!inView || document.hidden) video.pause();
      else if (video.paused && !video.error && !pausedByUser) {
        if (video === film) play();
        else playRecycling();
      }
    }
    video.addEventListener("pause", () => {
      if (inView && !document.hidden && video.paused) pausedByUser = true;
    });
    video.addEventListener("play", () => { pausedByUser = false; });
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { rootMargin: `-${topInset}px 0px 0px` });
    observer.observe(video);
    document.addEventListener("visibilitychange", syncPlayback);
  }

  const menu = document.querySelectorAll(".bar nav a");
  const sections = [...menu].map(link => document.querySelector(link.hash));
  const contact = document.querySelector("#contact");
  function markSection() {
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    const inquiry = atEnd && ["#supply", "#waste", "#contact"].includes(location.hash);
    const active = sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .35);
    menu.forEach((link, index) => {
      if (active === index && !inquiry && contact.getBoundingClientRect().top > innerHeight * .35) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", markSection, { passive: true });
  window.addEventListener("resize", markSection);
  window.addEventListener("hashchange", markSection);
  markSection();
}

for (const [selector, source] of [["#copy-address", ".location address"], ["#copy-phone", ".phone"]]) {
  const button = document.querySelector(selector);
  if (!button || !navigator.clipboard) continue;
  button.hidden = false;
  const status = button.closest("section").querySelector('[role="status"]');
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(document.querySelector(source).textContent.trim());
      status.textContent = "복사했습니다.";
    } catch {
      status.textContent = "텍스트를 선택해 직접 복사해 주세요.";
    }
  };
}
