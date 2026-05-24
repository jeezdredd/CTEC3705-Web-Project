import { Router } from "@oak/oak";
import * as Programmes from "../models/programme.ts";
import * as Modules from "../models/module.ts";
import * as Staff from "../models/staff.ts";
import * as Interests from "../models/interest.ts";
import { home, programmes as programmesView, programmeDetail, withdrawConfirm } from "../views/programmes.ts";
import { programmeList } from "../views/components.ts";
import { errorView } from "../views/error.ts";
import type { AppState } from "../middleware/session.ts";
import { setFlash } from "../middleware/session.ts";
import { formData } from "../lib/body.ts";

export const publicRouter = new Router<AppState>();

publicRouter.get("/", (ctx) => {
  const all = Programmes.listPublic();
  const featured = all.slice(0, 3);
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(home(featured, ctx.state.user));
});

publicRouter.get("/programmes", (ctx) => {
  const levelParam = ctx.request.url.searchParams.get("level");
  const level = levelParam === "UG" || levelParam === "PG" ? levelParam : undefined;
  const list = Programmes.listPublic(level);
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(programmesView({ programmes: list, level, user: ctx.state.user }));
});

publicRouter.get("/search", (ctx) => {
  const q = (ctx.request.url.searchParams.get("q") ?? "").trim();
  const levelParam = ctx.request.url.searchParams.get("level");
  const level = levelParam === "UG" || levelParam === "PG" ? levelParam : undefined;
  const list = q ? Programmes.search(q, level) : Programmes.listPublic(level);

  const accept = ctx.request.headers.get("accept") ?? "";
  if (accept.includes("application/json")) {
    ctx.response.type = "application/json";
    ctx.response.body = JSON.stringify({
      query: q,
      level: level ?? null,
      count: list.length,
      programmes: list.map((p) => ({ id: p.id, slug: p.slug, title: p.title, level: p.level, summary: p.summary })),
    });
    return;
  }

  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(programmesView({ programmes: list, level, q, user: ctx.state.user }));
});

publicRouter.get("/programmes/:slug", (ctx) => {
  const slug = ctx.params.slug;
  const programme = Programmes.findBySlug(slug);
  if (!programme || !programme.published) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({
      status: 404,
      title: "Programme not found",
      message: `No published programme matches "${slug}".`,
      showSearch: true,
      user: ctx.state.user,
    }));
    return;
  }
  const moduleRows = Modules.listByProgramme(programme.id);
  const modulesByYear = new Map<number, typeof moduleRows>();
  for (const m of moduleRows) {
    const arr = modulesByYear.get(m.year) ?? [];
    arr.push(m);
    modulesByYear.set(m.year, arr);
  }
  const staffByModuleId = new Map<number, ReturnType<typeof Staff.findById> & object>();
  for (const m of moduleRows) {
    if (m.leader_staff_id) {
      const s = Staff.findById(m.leader_staff_id);
      if (s) staffByModuleId.set(m.id, s);
    }
  }
  const sharedByModuleId = new Map<number, { slug: string; title: string }[]>();
  const seenModuleIds = new Set<number>();
  for (const m of moduleRows) {
    if (seenModuleIds.has(m.id)) continue;
    seenModuleIds.add(m.id);
    const others = Modules.listProgrammesForModule(m.id).filter((p) => p.id !== programme.id);
    if (others.length > 0) sharedByModuleId.set(m.id, others.map((p) => ({ slug: p.slug, title: p.title })));
  }
  const leader = programme.leader_staff_id ? Staff.findById(programme.leader_staff_id) : undefined;
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(programmeDetail({
    programme,
    modulesByYear,
    leader,
    staffByModuleId: staffByModuleId as Map<number, NonNullable<ReturnType<typeof Staff.findById>>>,
    sharedByModuleId,
    csrfToken: ctx.state.csrfToken,
    flashMessage: ctx.state.flash,
    user: ctx.state.user,
  }));
});

publicRouter.get("/interest/withdraw/:token", (ctx) => {
  const token = ctx.params.token;
  const interest = Interests.findByToken(token);
  if (!interest) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({
      status: 404,
      title: "Withdrawal link not found",
      message: "This unsubscribe link is invalid or has already been used.",
      user: ctx.state.user,
    }));
    return;
  }
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(withdrawConfirm({
    programmeTitle: interest.programme_title,
    token,
    csrfToken: ctx.state.csrfToken,
    user: ctx.state.user,
  }));
});

publicRouter.post("/interest/withdraw/:token", async (ctx) => {
  const token = ctx.params.token;
  const interest = Interests.findByToken(token);
  if (!interest) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Withdrawal link not found", user: ctx.state.user }));
    return;
  }
  await formData(ctx);
  Interests.deleteByToken(token);
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(withdrawConfirm({
    programmeTitle: interest.programme_title,
    token,
    csrfToken: ctx.state.csrfToken,
    done: true,
    user: ctx.state.user,
  }));
});

publicRouter.get("/programmes-partial", (ctx) => {
  const q = (ctx.request.url.searchParams.get("q") ?? "").trim();
  const levelParam = ctx.request.url.searchParams.get("level");
  const level = levelParam === "UG" || levelParam === "PG" ? levelParam : undefined;
  const list = q ? Programmes.search(q, level) : Programmes.listPublic(level);
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(programmeList(list));
});

export { setFlash };
