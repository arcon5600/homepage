const movie = document.querySelector("video");
const controls = document.querySelector(".controls");
const toggle = document.querySelector("#play");
const elapsed = document.querySelector(".time b");
const current = document.querySelector(".current");
const chapters = [...document.querySelectorAll(".scenes button")];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const duration = 20;
let inView = false;
let playRequested = !motion.matches && !navigator.connection?.saveData;
let raf = 0;
let active = -1;

function update() {
  const time = movie.currentTime;
  elapsed.textContent = "00:" + String(Math.floor(time)).padStart(2, "0");
  chapters.forEach((button, i) => {
    const start = Number(button.dataset.start);
    const end = Number(chapters[i + 1]?.dataset.start || duration);
    button.style.setProperty("--progress", Math.max(0, Math.min(1, (time - start) / (end - start))));
    if (time >= start && time < end && active !== i) {
      chapters[active]?.removeAttribute("aria-current");
      button.setAttribute("aria-current", "step");
      current.textContent = button.textContent;
      active = i;
    }
  });
}
function tick() {
  update();
  if (!movie.paused) raf = requestAnimationFrame(tick);
}
function reflectPlayer() {
  toggle.classList.toggle("playing", !movie.paused);
  toggle.setAttribute("aria-label", movie.paused ? "영상 재생" : "영상 일시정지");
  cancelAnimationFrame(raf);
  tick();
}
function loadMovie() {
  if (movie.hasAttribute("src")) return;
  movie.preload = "auto";
  movie.src = "media/AR-motion.mp4";
}
function sync() {
  if (!inView || document.hidden || !playRequested) {
    movie.pause();
    return;
  }
  loadMovie();
  movie.play().catch((error) => {
    if (error.name !== "AbortError") {
      playRequested = false;
      reflectPlayer();
    }
  });
}
function seek(start) {
  loadMovie();
  movie.currentTime = start;
  update();
}
toggle.addEventListener("click", () => {
  playRequested = movie.paused;
  sync();
});
chapters.forEach((button) => {
  button.addEventListener("click", () =>
    seek(Number(movie.paused ? button.dataset.still : button.dataset.start)),
  );
});
document.querySelector(".replay").addEventListener("click", () => {
  seek(3.3);
  playRequested = true;
  sync();
});
movie.addEventListener("play", reflectPlayer);
movie.addEventListener("pause", reflectPlayer);
movie.addEventListener("seeked", update);
movie.addEventListener("error", () => {
  controls.hidden = true;
  document.querySelector(".replay").hidden = true;
  const poster = new Image(960, 960);
  poster.src = movie.poster;
  poster.alt = movie.getAttribute("aria-label");
  movie.replaceWith(poster);
  observer.disconnect();
  playRequested = false;
});
motion.addEventListener("change", () => {
  if (motion.matches) {
    playRequested = false;
    sync();
  }
});
document.addEventListener("visibilitychange", sync);
const observer = new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  sync();
});
observer.observe(movie);
controls.hidden = false;
update();
