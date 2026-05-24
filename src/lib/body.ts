import type { AppState } from "../middleware/session.ts";

interface CtxLike {
  state: AppState;
  request: { body: { form(): Promise<URLSearchParams>; json(): Promise<unknown> } };
}

export async function formData(ctx: CtxLike): Promise<URLSearchParams> {
  if (ctx.state._formBody) return ctx.state._formBody;
  const body = await ctx.request.body.form();
  ctx.state._formBody = body;
  return body;
}

export async function jsonData<T = unknown>(ctx: CtxLike): Promise<T> {
  if (ctx.state._jsonBody !== undefined) return ctx.state._jsonBody as T;
  const body = await ctx.request.body.json() as T;
  ctx.state._jsonBody = body;
  return body;
}
