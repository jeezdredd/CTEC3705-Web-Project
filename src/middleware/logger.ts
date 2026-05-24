import type { Context, Next } from "@oak/oak";

export async function logger(ctx: Context, next: Next) {
  const t0 = performance.now();
  await next();
  const ms = (performance.now() - t0).toFixed(1);
  const method = ctx.request.method;
  const path = ctx.request.url.pathname;
  const status = ctx.response.status ?? 200;
  console.log(`[${new Date().toISOString()}] ${method} ${path} → ${status} (${ms}ms)`);
}
