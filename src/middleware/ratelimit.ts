import type { Context, Next, State } from "@oak/oak";

interface Bucket { tokens: number; resetAt: number }
const buckets = new Map<string, Bucket>();

export function rateLimit<S extends State = State>(opts: { key: string; limit: number; windowMs: number }) {
  return async (ctx: Context<S>, next: Next) => {
    const ip = ctx.request.ip || "anon";
    const k = `${opts.key}:${ip}`;
    const now = Date.now();
    let b = buckets.get(k);
    if (!b || b.resetAt < now) {
      b = { tokens: opts.limit, resetAt: now + opts.windowMs };
      buckets.set(k, b);
    }
    if (b.tokens <= 0) {
      ctx.response.status = 429;
      ctx.response.type = "text/plain";
      ctx.response.body = "Too many requests";
      return;
    }
    b.tokens--;
    await next();
  };
}
