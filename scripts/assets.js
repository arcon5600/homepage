import { copyFileSync, mkdirSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/media", { recursive: true });
copyFileSync("style.css", "dist/style.css");
copyFileSync("src/film.css", "dist/film.css");
copyFileSync("src/film.js", "dist/film.js");
for (const file of ["surface.jpg", "mix.jpg", "gravel.jpg", "plant.jpg"]) {
  copyFileSync(`media/${file}`, `dist/media/${file}`);
}
for (const file of ["cover.jpg", "AR-storyboard.mp4"]) {
  copyFileSync(`영상기획-v2/${file}`, `dist/media/${file}`);
}
