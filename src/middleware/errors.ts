import type { Context, Next } from "@oak/oak";
import { errorView } from "../views/error.ts";
import type { AppState } from "./session.ts";

export class HttpError extends Error {
  constructor(public status: number, message?: string, public hint?: string) {
    super(message ?? "");
  }
}

export async function errors(ctx: Context, next: Next) {
  const user = (ctx as Context<AppState>).state?.user ?? null;
  try {
    await next();
    if (ctx.response.body === undefined && ctx.response.writable !== false) {
      const u = (ctx as Context<AppState>).state?.user ?? null;
      ctx.response.status = 404;
      ctx.response.type = "text/html; charset=utf-8";
      ctx.response.body = String(errorView({ status: 404, user: u }));
    }
  } catch (err) {
    const u = (ctx as Context<AppState>).state?.user ?? user;
    if (err instanceof HttpError) {
      ctx.response.status = err.status;
      ctx.response.type = "text/html; charset=utf-8";
      ctx.response.body = String(errorView({
        status: err.status,
        message: err.message || undefined,
        hint: err.hint,
        user: u,
      }));
      return;
    }
    console.error("[error]", err);
    ctx.response.status = 500;
    ctx.response.type = "text/html; charset=utf-8";
    const detail = ctx.app.state && (ctx as unknown as { state: { isProduction?: boolean } }).state.isProduction
      ? undefined
      : (err instanceof Error ? `${err.name}: ${err.message}` : String(err));
    ctx.response.body = String(errorView({ status: 500, detail, user: u }));
  }
}
