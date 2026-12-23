import { Hono } from "hono";
import { home } from "./home.js";

const app = new Hono();

app.get("/", async (c) => {
  const url = new URL(c.req.url);
  if (url.hostname === "www.arcon.kr" && url.protocol === "http:") {
    url.protocol = "https:";
    return c.redirect(url.href, 301);
  }

  try {
    const { results } = await c.env.DB.prepare("SELECT * FROM products ORDER BY position").all();
    return c.html(home(results));
  } catch (error) {
    console.error("사업 분야 조회 실패", error);
    return c.html(home([]), 503);
  }
});

export default app;
