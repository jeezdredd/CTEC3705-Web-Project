import { Router } from "@oak/oak";
import * as Interests from "../models/interest.ts";
import * as Programmes from "../models/programme.ts";
import { z, validate } from "../lib/validate.ts";
import type { AppState } from "../middleware/session.ts";
import { formData, jsonData } from "../lib/body.ts";

export const interestRouter = new Router<AppState>();

const InterestSchema = z.object({
  programme_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Enter a valid email").max(200),
});

interestRouter.post("/api/interest", async (ctx) => {
  const wantsJson = (ctx.request.headers.get("accept") ?? "").includes("application/json")
    || (ctx.request.headers.get("content-type") ?? "").includes("application/json");

  let payload: Record<string, unknown>;
  if (wantsJson) {
    payload = (await jsonData<Record<string, unknown>>(ctx)) ?? {};
  } else {
    const fd = await formData(ctx);
    payload = Object.fromEntries(fd.entries());
  }

  const result = validate(InterestSchema, payload);
  if (!result.ok) {
    if (wantsJson) {
      ctx.response.status = 400;
      ctx.response.type = "application/json";
      ctx.response.body = JSON.stringify({ ok: false, errors: result.errors });
      return;
    }
    ctx.response.status = 400;
    ctx.response.body = "Invalid form submission";
    return;
  }

  const programme = Programmes.findById(result.data.programme_id);
  if (!programme || !programme.published) {
    if (wantsJson) {
      ctx.response.status = 404;
      ctx.response.type = "application/json";
      ctx.response.body = JSON.stringify({ ok: false, errors: { programme_id: "Unknown programme" } });
      return;
    }
    ctx.response.status = 404;
    ctx.response.body = "Programme not found";
    return;
  }

  if (Interests.existsForProgramme(programme.id, result.data.email)) {
    if (wantsJson) {
      ctx.response.type = "application/json";
      ctx.response.body = JSON.stringify({ ok: true, duplicate: true, message: "You are already registered for this programme." });
      return;
    }
    ctx.response.redirect(`/programmes/${programme.slug}`);
    return;
  }

  const interest = Interests.create(programme.id, result.data.email, result.data.name);

  if (wantsJson) {
    ctx.response.type = "application/json";
    ctx.response.body = JSON.stringify({
      ok: true,
      message: `Thanks ${result.data.name.split(" ")[0]}! We will email you about ${programme.title}.`,
      withdrawUrl: `/interest/withdraw/${interest.token}`,
    });
    return;
  }

  ctx.response.redirect(`/programmes/${programme.slug}?registered=1`);
});
