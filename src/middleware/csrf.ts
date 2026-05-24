import type { Context, Next } from "@oak/oak";
import { timingSafeEqual } from "../lib/csrf.ts";
import type { AppState } from "./session.ts";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

export async function csrfMiddleware(ctx: Context<AppState>, next: Next) {
  if (SAFE.has(ctx.request.method)) {
    await next();
    return;
  }
  const expected = ctx.state.csrfToken;
  let provided: string | null = null;

  const headerToken = ctx.request.headers.get("x-csrf-token");
  if (headerToken) provided = headerToken;

  if (!provided) {
    const ct = ctx.request.headers.get("content-type") ?? "";
    if (ct.includes("application/x-www-form-urlencoded") || ct.includes("multipart/form-data")) {
      const body = await ctx.request.body.form();
      provided = body.get("_csrf");
      ctx.state._formBody = body;
    } else if (ct.includes("application/json")) {
      try {
        const body = await ctx.request.body.json() as Record<string, unknown>;
        provided = typeof body?._csrf === "string" ? body._csrf : null;
        ctx.state._jsonBody = body;
      } catch {
        provided = null;
      }
    }
  }

  if (!provided || !expected || !timingSafeEqual(provided, expected)) {
    ctx.response.status = 403;
    ctx.response.type = "text/plain";
    ctx.response.body = "Invalid CSRF token";
    return;
  }
  await next();
}

