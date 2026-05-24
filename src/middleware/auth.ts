import type { Context, Next } from "@oak/oak";
import type { AppState } from "./session.ts";
import { errorView } from "../views/error.ts";

export async function requireAdmin(ctx: Context<AppState>, next: Next) {
  if (!ctx.state.user) {
    const next_ = encodeURIComponent(ctx.request.url.pathname + ctx.request.url.search);
    ctx.response.redirect(`/admin/login?next=${next_}`);
    return;
  }
  if (ctx.state.user.role !== "admin") {
    ctx.response.status = 403;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({
      status: 403,
      message: `Your account (role: ${ctx.state.user.role}) cannot access the editor area.`,
    }));
    return;
  }
  await next();
}
