import { Router } from "@oak/oak";
import * as Programmes from "../models/programme.ts";
import * as Modules from "../models/module.ts";
import * as Staff from "../models/staff.ts";
import * as Interests from "../models/interest.ts";
import { db } from "../db/client.ts";
import { z, validate } from "../lib/validate.ts";
import { formData } from "../lib/body.ts";
import type { AppState } from "../middleware/session.ts";
import { setFlash } from "../middleware/session.ts";
import { requireAdmin } from "../middleware/auth.ts";
import {
  dashboard,
  programmesIndex,
  programmeForm,
  modulesIndex,
  moduleForm,
  staffIndex,
  staffForm,
  mailingList,
} from "../views/admin.ts";
import { errorView } from "../views/error.ts";

export const adminRouter = new Router<AppState>();
adminRouter.use(requireAdmin);

function ctxBundle(ctx: { state: AppState }) {
  return {
    user: { email: ctx.state.user!.email, role: ctx.state.user!.role },
    csrfToken: ctx.state.csrfToken,
    flashMessage: ctx.state.flash,
  };
}

const optionalUrl = z.string().trim().max(500).refine(
  (v) => v === "" || /^https?:\/\//i.test(v),
  "Must be a URL or blank",
);

const ProgrammeSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i, "Slug must be lowercase letters, numbers and hyphens").max(120),
  level: z.enum(["UG", "PG"]),
  summary: z.string().trim().max(500),
  description: z.string().trim().max(10000),
  image_url: optionalUrl,
  leader_staff_id: z.string().trim(),
  published: z.string().optional(),
});

const ModuleSchema = z.object({
  code: z.string().trim().min(1).max(20),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(10000),
  image_url: optionalUrl,
  leader_staff_id: z.string().trim(),
});

const StaffSchema = z.object({
  name: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(200),
  bio: z.string().trim().max(2000),
  image_url: optionalUrl,
});

adminRouter.get("/admin", (ctx) => {
  const stats = {
    programmes: db().prepare("SELECT COUNT(*) AS c FROM programmes").get<{ c: number }>()?.c ?? 0,
    published: db().prepare("SELECT COUNT(*) AS c FROM programmes WHERE published = 1").get<{ c: number }>()?.c ?? 0,
    modules: db().prepare("SELECT COUNT(*) AS c FROM modules").get<{ c: number }>()?.c ?? 0,
    staff: db().prepare("SELECT COUNT(*) AS c FROM staff").get<{ c: number }>()?.c ?? 0,
    interests: db().prepare("SELECT COUNT(*) AS c FROM interests").get<{ c: number }>()?.c ?? 0,
  };
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(dashboard(ctxBundle(ctx), stats));
});

adminRouter.get("/admin/programmes", (ctx) => {
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(programmesIndex(ctxBundle(ctx), Programmes.listAll()));
});

adminRouter.get("/admin/programmes/new", (ctx) => {
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(programmeForm(ctxBundle(ctx), {
    staff: Staff.listAll(),
    modules: Modules.listAll(),
    assigned: [],
  }));
});

adminRouter.post("/admin/programmes", async (ctx) => {
  const fd = await formData(ctx);
  const values = Object.fromEntries(fd.entries());
  const result = validate(ProgrammeSchema, values);
  if (!result.ok) {
    ctx.response.status = 400;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(programmeForm(ctxBundle(ctx), {
      staff: Staff.listAll(),
      modules: Modules.listAll(),
      assigned: [],
      values: values as Record<string, string>,
      errors: result.errors,
    }));
    return;
  }
  try {
    const id = Programmes.create({
      title: result.data.title,
      slug: result.data.slug,
      level: result.data.level,
      summary: result.data.summary,
      description: result.data.description,
      image_url: result.data.image_url || null,
      leader_staff_id: result.data.leader_staff_id ? Number(result.data.leader_staff_id) : null,
      published: result.data.published === "1",
    });
    await setFlash(ctx, "success", "Programme created.");
    ctx.response.redirect(`/admin/programmes/${id}/edit`);
  } catch (err) {
    await setFlash(ctx, "error", `Could not create: ${(err as Error).message}`);
    ctx.response.redirect("/admin/programmes/new");
  }
});

adminRouter.get("/admin/programmes/:id/edit", (ctx) => {
  const id = Number(ctx.params.id);
  const programme = Programmes.findById(id);
  if (!programme) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Record not found", message: "This item no longer exists. It may have been deleted by another editor." }));
    return;
  }
  const assigned = db()
    .prepare("SELECT module_id, year FROM programme_modules WHERE programme_id = ? ORDER BY year, module_id")
    .all<{ module_id: number; year: number }>(id);
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(programmeForm(ctxBundle(ctx), {
    programme,
    staff: Staff.listAll(),
    modules: Modules.listAll(),
    assigned,
  }));
});

adminRouter.post("/admin/programmes/:id", async (ctx) => {
  const id = Number(ctx.params.id);
  const programme = Programmes.findById(id);
  if (!programme) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Record not found", message: "This item no longer exists. It may have been deleted by another editor." }));
    return;
  }
  const fd = await formData(ctx);
  const values = Object.fromEntries(fd.entries());
  const result = validate(ProgrammeSchema, values);
  if (!result.ok) {
    const assigned = db()
      .prepare("SELECT module_id, year FROM programme_modules WHERE programme_id = ?")
      .all<{ module_id: number; year: number }>(id);
    ctx.response.status = 400;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(programmeForm(ctxBundle(ctx), {
      programme,
      staff: Staff.listAll(),
      modules: Modules.listAll(),
      assigned,
      values: values as Record<string, string>,
      errors: result.errors,
    }));
    return;
  }
  Programmes.update(id, {
    title: result.data.title,
    slug: result.data.slug,
    level: result.data.level,
    summary: result.data.summary,
    description: result.data.description,
    image_url: result.data.image_url || null,
    leader_staff_id: result.data.leader_staff_id ? Number(result.data.leader_staff_id) : null,
    published: result.data.published === "1",
  });
  await setFlash(ctx, "success", "Programme updated.");
  ctx.response.redirect(`/admin/programmes/${id}/edit`);
});

adminRouter.post("/admin/programmes/:id/publish", async (ctx) => {
  await formData(ctx);
  const id = Number(ctx.params.id);
  const programme = Programmes.findById(id);
  if (!programme) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Record not found", message: "This item no longer exists. It may have been deleted by another editor." }));
    return;
  }
  Programmes.setPublished(id, !programme.published);
  await setFlash(ctx, "success", programme.published ? "Programme unpublished." : "Programme published.");
  ctx.response.redirect("/admin/programmes");
});

adminRouter.post("/admin/programmes/:id/delete", async (ctx) => {
  await formData(ctx);
  Programmes.remove(Number(ctx.params.id));
  await setFlash(ctx, "success", "Programme deleted.");
  ctx.response.redirect("/admin/programmes");
});

adminRouter.post("/admin/programmes/:id/modules/assign", async (ctx) => {
  const fd = await formData(ctx);
  Modules.assign(Number(ctx.params.id), Number(fd.get("module_id")), Number(fd.get("year")));
  await setFlash(ctx, "success", "Module assigned.");
  ctx.response.redirect(`/admin/programmes/${ctx.params.id}/edit`);
});

adminRouter.post("/admin/programmes/:id/modules/unassign", async (ctx) => {
  const fd = await formData(ctx);
  Modules.unassign(Number(ctx.params.id), Number(fd.get("module_id")), Number(fd.get("year")));
  await setFlash(ctx, "success", "Module removed.");
  ctx.response.redirect(`/admin/programmes/${ctx.params.id}/edit`);
});

adminRouter.get("/admin/modules", (ctx) => {
  const rows = db()
    .prepare("SELECT m.*, s.name AS leader_name FROM modules m LEFT JOIN staff s ON s.id = m.leader_staff_id ORDER BY m.code")
    .all<Modules.Module & { leader_name: string | null }>();
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(modulesIndex(ctxBundle(ctx), rows.map((r) => ({ ...r, leader_name: r.leader_name ?? undefined }))));
});

adminRouter.get("/admin/modules/new", (ctx) => {
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(moduleForm(ctxBundle(ctx), { staff: Staff.listAll() }));
});

adminRouter.post("/admin/modules", async (ctx) => {
  const fd = await formData(ctx);
  const values = Object.fromEntries(fd.entries());
  const result = validate(ModuleSchema, values);
  if (!result.ok) {
    ctx.response.status = 400;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(moduleForm(ctxBundle(ctx), {
      staff: Staff.listAll(),
      values: values as Record<string, string>,
      errors: result.errors,
    }));
    return;
  }
  Modules.create({
    code: result.data.code,
    title: result.data.title,
    description: result.data.description,
    image_url: result.data.image_url || null,
    leader_staff_id: result.data.leader_staff_id ? Number(result.data.leader_staff_id) : null,
  });
  await setFlash(ctx, "success", "Module created.");
  ctx.response.redirect("/admin/modules");
});

adminRouter.get("/admin/modules/:id/edit", (ctx) => {
  const id = Number(ctx.params.id);
  const module_ = Modules.findById(id);
  if (!module_) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Record not found", message: "This item no longer exists. It may have been deleted by another editor." }));
    return;
  }
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(moduleForm(ctxBundle(ctx), { module: module_, staff: Staff.listAll() }));
});

adminRouter.post("/admin/modules/:id", async (ctx) => {
  const id = Number(ctx.params.id);
  const module_ = Modules.findById(id);
  if (!module_) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Record not found", message: "This item no longer exists. It may have been deleted by another editor." }));
    return;
  }
  const fd = await formData(ctx);
  const values = Object.fromEntries(fd.entries());
  const result = validate(ModuleSchema, values);
  if (!result.ok) {
    ctx.response.status = 400;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(moduleForm(ctxBundle(ctx), {
      module: module_,
      staff: Staff.listAll(),
      values: values as Record<string, string>,
      errors: result.errors,
    }));
    return;
  }
  Modules.update(id, {
    code: result.data.code,
    title: result.data.title,
    description: result.data.description,
    image_url: result.data.image_url || null,
    leader_staff_id: result.data.leader_staff_id ? Number(result.data.leader_staff_id) : null,
  });
  await setFlash(ctx, "success", "Module updated.");
  ctx.response.redirect("/admin/modules");
});

adminRouter.post("/admin/modules/:id/delete", async (ctx) => {
  await formData(ctx);
  Modules.remove(Number(ctx.params.id));
  await setFlash(ctx, "success", "Module deleted.");
  ctx.response.redirect("/admin/modules");
});

adminRouter.get("/admin/staff", (ctx) => {
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(staffIndex(ctxBundle(ctx), Staff.listAll()));
});

adminRouter.get("/admin/staff/new", (ctx) => {
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(staffForm(ctxBundle(ctx), {}));
});

adminRouter.post("/admin/staff", async (ctx) => {
  const fd = await formData(ctx);
  const values = Object.fromEntries(fd.entries());
  const result = validate(StaffSchema, values);
  if (!result.ok) {
    ctx.response.status = 400;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(staffForm(ctxBundle(ctx), { values: values as Record<string, string>, errors: result.errors }));
    return;
  }
  Staff.create(result.data.name, result.data.title, result.data.bio, result.data.image_url || null);
  await setFlash(ctx, "success", "Staff member created.");
  ctx.response.redirect("/admin/staff");
});

adminRouter.get("/admin/staff/:id/edit", (ctx) => {
  const s = Staff.findById(Number(ctx.params.id));
  if (!s) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Record not found", message: "This item no longer exists. It may have been deleted by another editor." }));
    return;
  }
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(staffForm(ctxBundle(ctx), { staff: s }));
});

adminRouter.post("/admin/staff/:id", async (ctx) => {
  const id = Number(ctx.params.id);
  const s = Staff.findById(id);
  if (!s) {
    ctx.response.status = 404;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(errorView({ status: 404, title: "Record not found", message: "This item no longer exists. It may have been deleted by another editor." }));
    return;
  }
  const fd = await formData(ctx);
  const values = Object.fromEntries(fd.entries());
  const result = validate(StaffSchema, values);
  if (!result.ok) {
    ctx.response.status = 400;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(staffForm(ctxBundle(ctx), { staff: s, values: values as Record<string, string>, errors: result.errors }));
    return;
  }
  Staff.update(id, result.data.name, result.data.title, result.data.bio, result.data.image_url || null);
  await setFlash(ctx, "success", "Staff updated.");
  ctx.response.redirect("/admin/staff");
});

adminRouter.post("/admin/staff/:id/delete", async (ctx) => {
  await formData(ctx);
  Staff.remove(Number(ctx.params.id));
  await setFlash(ctx, "success", "Staff member removed.");
  ctx.response.redirect("/admin/staff");
});

adminRouter.get("/admin/mailing-list", (ctx) => {
  const programmeIdParam = ctx.request.url.searchParams.get("programme_id");
  const programmeId = programmeIdParam ? Number(programmeIdParam) : undefined;
  let rows;
  if (programmeId) {
    const list = Interests.listByProgramme(programmeId);
    const programme = Programmes.findById(programmeId);
    rows = list.map((r) => ({ ...r, programme_title: programme?.title }));
  } else {
    rows = Interests.listAll();
  }
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(mailingList(ctxBundle(ctx), {
    programmes: Programmes.listAll(),
    selectedProgrammeId: programmeId,
    rows,
  }));
});

adminRouter.get("/admin/mailing-list.csv", (ctx) => {
  const programmeIdParam = ctx.request.url.searchParams.get("programme_id");
  const programmeId = programmeIdParam ? Number(programmeIdParam) : undefined;
  const rows = programmeId ? Interests.listByProgramme(programmeId).map((r) => ({ ...r, programme_title: Programmes.findById(programmeId)?.title ?? "" })) : Interests.listAll();
  const lines: string[] = ["name,email,programme,registered_at"];
  const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
  for (const r of rows) {
    lines.push([esc(r.name), esc(r.email), esc((r as { programme_title?: string }).programme_title ?? ""), esc(r.created_at)].join(","));
  }
  ctx.response.type = "text/csv; charset=utf-8";
  ctx.response.headers.set("Content-Disposition", `attachment; filename="mailing-list${programmeId ? `-${programmeId}` : ""}.csv"`);
  ctx.response.body = lines.join("\n");
});

adminRouter.post("/admin/interests/:id/delete", async (ctx) => {
  await formData(ctx);
  Interests.deleteById(Number(ctx.params.id));
  await setFlash(ctx, "success", "Registration removed.");
  ctx.response.redirect("/admin/mailing-list");
});
