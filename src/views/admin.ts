import { html, Html } from "../lib/html.ts";
import { layout } from "./layout.ts";
import { csrfInput, flash, field, selectField } from "./components.ts";
import type { Programme } from "../models/programme.ts";
import type { Module } from "../models/module.ts";
import type { Staff } from "../models/staff.ts";
import type { Interest, InterestRow } from "../models/interest.ts";

interface AdminCtx {
  user: { email: string; role: string };
  csrfToken: string;
  flashMessage?: { kind: "success" | "error" | "info"; text: string };
}

function adminShell(ctx: AdminCtx, title: string, body: Html, active = "dashboard"): Html {
  const link = (href: string, label: string, key: string, num: string) =>
    html`<a href="${href}" class="${active === key ? "side-nav__link side-nav__link--active" : "side-nav__link"}">
      <span class="side-nav__num" aria-hidden="true">${num}</span>
      <span class="side-nav__label">${label}</span>
    </a>`;
  return layout({
    title: `Admin · ${title}`,
    user: ctx.user,
    activeNav: "admin",
    variant: "admin",
    body: html`<div class="admin">
      <aside class="side-nav" aria-label="Admin sections">
        <p class="side-nav__overline" aria-hidden="true">// ADMIN.DESK</p>
        ${link("/admin", "Dashboard", "dashboard", "01")}
        ${link("/admin/programmes", "Programmes", "programmes", "02")}
        ${link("/admin/modules", "Modules", "modules", "03")}
        ${link("/admin/staff", "Staff", "staff", "04")}
        ${link("/admin/mailing-list", "Mailing list", "mailing", "05")}
        <form method="post" action="/admin/logout" class="side-nav__logout">
          ${csrfInput(ctx.csrfToken)}
          <button type="submit" class="btn btn--text">Sign out →</button>
        </form>
      </aside>
      <section class="admin__main">
        <header class="admin__header">
          <p class="admin__overline" aria-hidden="true">// ${active.toUpperCase()}</p>
          <h1 class="admin__title">${title}</h1>
          <p class="admin__user">Signed in as <strong>${ctx.user.email}</strong> · role <code>${ctx.user.role}</code></p>
        </header>
        ${ctx.flashMessage ? flash(ctx.flashMessage.text, ctx.flashMessage.kind) : ""}
        ${body}
      </section>
    </div>`,
  });
}

export function dashboard(ctx: AdminCtx, stats: { programmes: number; modules: number; staff: number; interests: number; published: number }): Html {
  return adminShell(ctx, "Dashboard", html`<div class="stat-grid">
    <div class="stat"><div class="stat__num">${stats.programmes}</div><div class="stat__lbl">Programmes</div></div>
    <div class="stat"><div class="stat__num">${stats.published}</div><div class="stat__lbl">Published</div></div>
    <div class="stat"><div class="stat__num">${stats.modules}</div><div class="stat__lbl">Modules</div></div>
    <div class="stat"><div class="stat__num">${stats.staff}</div><div class="stat__lbl">Staff</div></div>
    <div class="stat"><div class="stat__num">${stats.interests}</div><div class="stat__lbl">Interest registrations</div></div>
  </div>`);
}

export function programmesIndex(ctx: AdminCtx, programmes: Programme[]): Html {
  return adminShell(
    ctx,
    "Programmes",
    html`<div class="toolbar">
      <a href="/admin/programmes/new" class="btn btn--primary">New programme</a>
    </div>
    <table class="data-table">
      <thead><tr><th>Title</th><th>Level</th><th>Slug</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>
        ${programmes.map((p) => html`<tr>
          <td><a href="/admin/programmes/${p.id}/edit">${p.title}</a></td>
          <td>${p.level}</td>
          <td><code>${p.slug}</code></td>
          <td>${p.published ? html`<span class="badge badge--ug">Published</span>` : html`<span class="badge">Draft</span>`}</td>
          <td class="actions">
            <form method="post" action="/admin/programmes/${p.id}/publish" class="inline">
              ${csrfInput(ctx.csrfToken)}
              <button class="btn btn--text" type="submit">${p.published ? "Unpublish" : "Publish"}</button>
            </form>
            <form method="post" action="/admin/programmes/${p.id}/delete" class="inline" data-confirm="Delete this programme?">
              ${csrfInput(ctx.csrfToken)}
              <button class="btn btn--text danger" type="submit">Delete</button>
            </form>
          </td>
        </tr>`)}
      </tbody>
    </table>`,
    "programmes",
  );
}

export function programmeForm(ctx: AdminCtx, opts: {
  programme?: Programme;
  staff: Staff[];
  modules: Module[];
  assigned: { module_id: number; year: number }[];
  values?: Record<string, string>;
  errors?: Record<string, string>;
}): Html {
  const v = (name: string, fallback?: string) => opts.values?.[name] ?? fallback ?? "";
  const p = opts.programme;
  const isEdit = !!p;
  const action = isEdit ? `/admin/programmes/${p!.id}` : "/admin/programmes";
  const staffOptions = [{ value: "", label: "(none)" }, ...opts.staff.map((s) => ({ value: String(s.id), label: `${s.name} — ${s.title}` }))];

  const body = html`
    <form method="post" action="${action}" class="stack">
      ${csrfInput(ctx.csrfToken)}
      ${field({ name: "title", label: "Title", required: true, value: v("title", p?.title), error: opts.errors?.title })}
      ${field({ name: "slug", label: "Slug", required: true, value: v("slug", p?.slug), hint: "URL fragment, e.g. bsc-cyber-security", error: opts.errors?.slug })}
      ${selectField({ name: "level", label: "Level", required: true, value: v("level", p?.level), options: [{ value: "UG", label: "Undergraduate" }, { value: "PG", label: "Postgraduate" }] })}
      ${field({ name: "summary", label: "Summary", required: true, value: v("summary", p?.summary), error: opts.errors?.summary })}
      ${field({ name: "description", label: "Description", required: true, textarea: true, value: v("description", p?.description), error: opts.errors?.description })}
      ${field({ name: "image_url", label: "Image URL", value: v("image_url", p?.image_url ?? "") })}
      ${selectField({ name: "leader_staff_id", label: "Programme leader", value: v("leader_staff_id", p?.leader_staff_id ? String(p.leader_staff_id) : ""), options: staffOptions })}
      <label class="checkbox">
        <input type="checkbox" name="published" value="1" ${p?.published || v("published") === "1" ? "checked" : ""} />
        Published (visible on public site)
      </label>
      <button type="submit" class="btn btn--primary">${isEdit ? "Save changes" : "Create programme"}</button>
    </form>

    ${isEdit ? html`<section class="section">
      <h2>Modules in this programme</h2>
      <table class="data-table">
        <thead><tr><th>Code</th><th>Title</th><th>Year</th><th></th></tr></thead>
        <tbody>
          ${opts.assigned.map((a) => {
            const m = opts.modules.find((mm) => mm.id === a.module_id);
            return m
              ? html`<tr>
                  <td><code>${m.code}</code></td>
                  <td>${m.title}</td>
                  <td>Year ${a.year}</td>
                  <td>
                    <form method="post" action="/admin/programmes/${p!.id}/modules/unassign" class="inline">
                      ${csrfInput(ctx.csrfToken)}
                      <input type="hidden" name="module_id" value="${m.id}" />
                      <input type="hidden" name="year" value="${a.year}" />
                      <button class="btn btn--text danger" type="submit">Remove</button>
                    </form>
                  </td>
                </tr>`
              : "";
          })}
        </tbody>
      </table>
      <form method="post" action="/admin/programmes/${p!.id}/modules/assign" class="inline-form">
        ${csrfInput(ctx.csrfToken)}
        ${selectField({ name: "module_id", label: "Module", required: true, options: opts.modules.map((m) => ({ value: String(m.id), label: `${m.code} — ${m.title}` })) })}
        ${selectField({ name: "year", label: "Year", required: true, options: [1, 2, 3, 4].map((y) => ({ value: String(y), label: `Year ${y}` })) })}
        <button type="submit" class="btn">Add module</button>
      </form>
    </section>` : ""}
  `;
  return adminShell(ctx, isEdit ? `Edit ${p!.title}` : "New programme", body, "programmes");
}

export function modulesIndex(ctx: AdminCtx, modules: (Module & { leader_name?: string })[]): Html {
  return adminShell(ctx, "Modules", html`<div class="toolbar">
    <a href="/admin/modules/new" class="btn btn--primary">New module</a>
  </div>
  <table class="data-table">
    <thead><tr><th>Code</th><th>Title</th><th>Leader</th><th>Actions</th></tr></thead>
    <tbody>
      ${modules.map((m) => html`<tr>
        <td><code>${m.code}</code></td>
        <td><a href="/admin/modules/${m.id}/edit">${m.title}</a></td>
        <td>${m.leader_name ?? "—"}</td>
        <td class="actions">
          <form method="post" action="/admin/modules/${m.id}/delete" class="inline" data-confirm="Delete this module?">
            ${csrfInput(ctx.csrfToken)}
            <button class="btn btn--text danger" type="submit">Delete</button>
          </form>
        </td>
      </tr>`)}
    </tbody>
  </table>`, "modules");
}

export function moduleForm(ctx: AdminCtx, opts: {
  module?: Module;
  staff: Staff[];
  values?: Record<string, string>;
  errors?: Record<string, string>;
}): Html {
  const v = (name: string, fallback?: string) => opts.values?.[name] ?? fallback ?? "";
  const m = opts.module;
  const isEdit = !!m;
  const action = isEdit ? `/admin/modules/${m!.id}` : "/admin/modules";
  const staffOptions = [{ value: "", label: "(none)" }, ...opts.staff.map((s) => ({ value: String(s.id), label: `${s.name} — ${s.title}` }))];

  return adminShell(ctx, isEdit ? `Edit ${m!.title}` : "New module", html`<form method="post" action="${action}" class="stack">
    ${csrfInput(ctx.csrfToken)}
    ${field({ name: "code", label: "Code", required: true, value: v("code", m?.code), error: opts.errors?.code })}
    ${field({ name: "title", label: "Title", required: true, value: v("title", m?.title), error: opts.errors?.title })}
    ${field({ name: "description", label: "Description", textarea: true, value: v("description", m?.description) })}
    ${field({ name: "image_url", label: "Image URL", value: v("image_url", m?.image_url ?? "") })}
    ${selectField({ name: "leader_staff_id", label: "Module leader", value: v("leader_staff_id", m?.leader_staff_id ? String(m.leader_staff_id) : ""), options: staffOptions })}
    <button type="submit" class="btn btn--primary">${isEdit ? "Save" : "Create"}</button>
  </form>`, "modules");
}

export function staffIndex(ctx: AdminCtx, staff: Staff[]): Html {
  return adminShell(ctx, "Staff", html`<div class="toolbar">
    <a href="/admin/staff/new" class="btn btn--primary">New staff member</a>
  </div>
  <table class="data-table">
    <thead><tr><th>Name</th><th>Title</th><th>Actions</th></tr></thead>
    <tbody>
      ${staff.map((s) => html`<tr>
        <td><a href="/admin/staff/${s.id}/edit">${s.name}</a></td>
        <td>${s.title}</td>
        <td class="actions">
          <form method="post" action="/admin/staff/${s.id}/delete" class="inline" data-confirm="Delete this staff member?">
            ${csrfInput(ctx.csrfToken)}
            <button class="btn btn--text danger" type="submit">Delete</button>
          </form>
        </td>
      </tr>`)}
    </tbody>
  </table>`, "staff");
}

export function staffForm(ctx: AdminCtx, opts: { staff?: Staff; values?: Record<string, string>; errors?: Record<string, string> }): Html {
  const v = (name: string, fallback?: string) => opts.values?.[name] ?? fallback ?? "";
  const s = opts.staff;
  const isEdit = !!s;
  const action = isEdit ? `/admin/staff/${s!.id}` : "/admin/staff";
  return adminShell(ctx, isEdit ? `Edit ${s!.name}` : "New staff member", html`<form method="post" action="${action}" class="stack">
    ${csrfInput(ctx.csrfToken)}
    ${field({ name: "name", label: "Name", required: true, value: v("name", s?.name), error: opts.errors?.name })}
    ${field({ name: "title", label: "Title", required: true, value: v("title", s?.title), error: opts.errors?.title })}
    ${field({ name: "bio", label: "Bio", textarea: true, value: v("bio", s?.bio) })}
    ${field({ name: "image_url", label: "Image URL", value: v("image_url", s?.image_url ?? "") })}
    <button type="submit" class="btn btn--primary">${isEdit ? "Save" : "Create"}</button>
  </form>`, "staff");
}

export function mailingList(ctx: AdminCtx, opts: {
  programmes: Programme[];
  selectedProgrammeId?: number;
  rows: (Interest & { programme_title?: string })[];
}): Html {
  return adminShell(ctx, "Mailing list", html`<form method="get" action="/admin/mailing-list" class="inline-form">
    ${selectField({
      name: "programme_id",
      label: "Filter by programme",
      value: opts.selectedProgrammeId ? String(opts.selectedProgrammeId) : "",
      options: [{ value: "", label: "All programmes" }, ...opts.programmes.map((p) => ({ value: String(p.id), label: p.title }))],
    })}
    <button class="btn" type="submit">Apply</button>
    <a class="btn btn--primary" href="/admin/mailing-list.csv${opts.selectedProgrammeId ? `?programme_id=${opts.selectedProgrammeId}` : ""}">Export CSV</a>
  </form>

  <table class="data-table">
    <thead><tr><th>Name</th><th>Email</th><th>Programme</th><th>Registered</th><th></th></tr></thead>
    <tbody>
      ${opts.rows.length === 0
        ? html`<tr><td colspan="5" class="empty">No registrations yet.</td></tr>`
        : opts.rows.map((r) => html`<tr>
            <td>${r.name}</td>
            <td><a href="mailto:${r.email}">${r.email}</a></td>
            <td>${(r as InterestRow).programme_title ?? ""}</td>
            <td>${r.created_at}</td>
            <td>
              <form method="post" action="/admin/interests/${r.id}/delete" class="inline" data-confirm="Remove this registration?">
                ${csrfInput(ctx.csrfToken)}
                <button class="btn btn--text danger" type="submit">Remove</button>
              </form>
            </td>
          </tr>`)}
    </tbody>
  </table>`, "mailing");
}
