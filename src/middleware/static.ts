import type { Context, Next } from "@oak/oak";
import { contentType } from "@std/media-types";
import { extname, join, normalize, resolve } from "@std/path";

const ROOT = resolve(Deno.cwd(), "public");

export async function staticFiles(ctx: Context, next: Next) {
  if (ctx.request.method !== "GET" && ctx.request.method !== "HEAD") {
    await next();
    return;
  }
  const path = ctx.request.url.pathname;
  if (path === "/" || path.endsWith("/")) {
    await next();
    return;
  }

  const rel = normalize(decodeURIComponent(path)).replace(/^\/+/, "");
  const abs = resolve(join(ROOT, rel));
  if (!abs.startsWith(ROOT + "/") && abs !== ROOT) {
    await next();
    return;
  }

  let stat: Deno.FileInfo;
  try {
    stat = await Deno.stat(abs);
  } catch {
    await next();
    return;
  }
  if (!stat.isFile) {
    await next();
    return;
  }

  const type = contentType(extname(abs)) ?? "application/octet-stream";
  ctx.response.headers.set("Content-Type", type);
  if (stat.mtime) ctx.response.headers.set("Last-Modified", stat.mtime.toUTCString());
  ctx.response.headers.set("Cache-Control", "public, max-age=300");
  ctx.response.body = await Deno.readFile(abs);
}
