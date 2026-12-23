const film = document.querySelector(".film video");
const start = document.querySelector("#start");
const sound = document.querySelector("#sound");

function run() {
  if (!film.hasAttribute("src")) film.src = "/media/AR-storyboard.mp4";
  if (film.ended) film.currentTime = 0;
  film.play().catch(() => { start.textContent = "영상 재생"; });
}

start.onclick = () => film.paused ? run() : film.pause();
sound.onclick = () => {
  film.muted = !film.muted;
  sound.textContent = film.muted ? "소리 켜기" : "소리 끄기";
  if (!film.muted && film.paused) run();
};
film.onplay = () => { start.textContent = "일시정지"; };
film.onpause = () => { start.textContent = film.ended ? "다시 보기" : "이어 보기"; };
film.onended = () => { start.textContent = "다시 보기"; };
film.onerror = () => {
  start.hidden = sound.hidden = true;
  const poster = new Image();
  poster.src = film.poster;
  poster.alt = film.getAttribute("aria-label");
  film.replaceWith(poster);
};

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
if (!reduce.matches && !navigator.connection?.saveData) run();
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) film.pause();
}).observe(film);
