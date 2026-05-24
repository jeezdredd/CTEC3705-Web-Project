import { html, Html } from "../lib/html.ts";
import { layout } from "./layout.ts";
import { programmeList, csrfInput, flash } from "./components.ts";
import type { Programme } from "../models/programme.ts";
import type { ProgrammeModuleRow } from "../models/module.ts";
import type { Staff } from "../models/staff.ts";

type ViewUser = { email: string; role: string } | null | undefined;

export function home(featured: Programme[], user?: ViewUser): Html {
  return layout({
    title: "Index",
    activeNav: "home",
    user: user ?? null,
    body: html`<section class="hero">
      <div class="hero__head">
        <span class="tag tag--accent">// 01 / FRONTPAGE</span>
        <span class="tag">EDITION SS·26</span>
      </div>
      <h1 class="kicker">
        <span class="kicker__line">Pick a degree</span>
        <span class="kicker__line">that <em class="hl">actually</em></span>
        <span class="kicker__line">teaches you</span>
        <span class="kicker__line">something.</span>
      </h1>
      <div class="hero__panels">
        <div class="panel panel--lede">
          <p class="panel__overline">// READ.ME</p>
          <p>Undergraduate and postgraduate programmes, listed flat. No marketing fluff. Each programme links to its modules, the people who teach them, and an interest form that actually works.</p>
          <div class="panel__cta">
            <a class="btn btn--primary" href="/programmes">Open catalogue</a>
            <a class="btn" href="/programmes?level=PG">Postgraduate ↗</a>
          </div>
        </div>
        <div class="panel panel--stats" role="list" aria-label="Catalogue at a glance">
          <div class="stat-row" role="listitem">
            <span class="stat-row__num">06</span>
            <span class="stat-row__label">Programmes live</span>
          </div>
          <div class="stat-row" role="listitem">
            <span class="stat-row__num">12</span>
            <span class="stat-row__label">Modules in rotation</span>
          </div>
          <div class="stat-row" role="listitem">
            <span class="stat-row__num">06</span>
            <span class="stat-row__label">Faculty members</span>
          </div>
          <div class="stat-row" role="listitem">
            <span class="stat-row__num">∞</span>
            <span class="stat-row__label">Hours of work, probably</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="featured-heading">
      <div class="section__head">
        <span class="tag tag--accent">// 02 / FEATURED</span>
        <h2 id="featured-heading" class="h-block">Picked from this term's catalogue</h2>
        <p class="h-block__sub"><a href="/programmes">See all six →</a></p>
      </div>
      ${programmeList(featured)}
    </section>`,
  });
}

export function programmes(opts: {
  programmes: Programme[];
  level?: "UG" | "PG";
  q?: string;
  user?: ViewUser;
}): Html {
  const ugActive = opts.level === "UG" ? "chip chip--active" : "chip";
  const pgActive = opts.level === "PG" ? "chip chip--active" : "chip";
  const allActive = !opts.level ? "chip chip--active" : "chip";

  return layout({
    title: "Programmes",
    activeNav: "programmes",
    user: opts.user ?? null,
    body: html`<section class="section">
      <div class="section__head">
        <span class="tag tag--accent">// CATALOGUE</span>
        <h1 class="h-block">All programmes</h1>
        <p class="h-block__sub">${opts.programmes.length} result${opts.programmes.length === 1 ? "" : "s"}${opts.level ? ` · ${opts.level === "UG" ? "Undergraduate" : "Postgraduate"} only` : ""}${opts.q ? ` · matching "${opts.q}"` : ""}</p>
      </div>

      <div class="controlbar">
        <form class="searchbox" role="search" action="/search" method="get">
          <label for="q" class="visually-hidden">Search programmes</label>
          <span class="searchbox__prefix" aria-hidden="true">→</span>
          <input id="q" name="q" type="search" placeholder="cyber, ai, games…" value="${opts.q ?? ""}" autocomplete="off" />
          <button type="submit" class="searchbox__btn">Search</button>
        </form>

        <nav class="chips" aria-label="Filter by level">
          <a class="${allActive}" href="/programmes">All</a>
          <a class="${ugActive}" href="/programmes?level=UG">UG</a>
          <a class="${pgActive}" href="/programmes?level=PG">PG</a>
        </nav>
      </div>

      <div id="results" aria-live="polite">
        ${programmeList(opts.programmes)}
      </div>
    </section>`,
  });
}

export function programmeDetail(opts: {
  programme: Programme;
  modulesByYear: Map<number, ProgrammeModuleRow[]>;
  leader: Staff | undefined;
  staffByModuleId: Map<number, Staff>;
  sharedByModuleId: Map<number, { slug: string; title: string }[]>;
  csrfToken: string;
  flashMessage?: { kind: "success" | "error" | "info"; text: string };
  user?: ViewUser;
}): Html {
  const { programme: p } = opts;
  const years = [...opts.modulesByYear.keys()].sort();

  return layout({
    title: p.title,
    description: p.summary,
    activeNav: "programmes",
    user: opts.user ?? null,
    body: html`<article class="programme">
      <p class="crumb"><a href="/programmes">← Back to catalogue</a></p>

      <header class="programme__head">
        <div class="programme__tags">
          <span class="tag tag--accent">${p.level === "UG" ? "UNDERGRADUATE" : "POSTGRADUATE"}</span>
          <span class="tag">CODE.${String(p.id).padStart(3, "0")}</span>
        </div>
        <h1 class="programme__title">${p.title}</h1>
        <p class="programme__lede">${p.summary}</p>
        ${p.image_url ? html`<figure class="programme__figure">
          <img src="${p.image_url}" alt="${p.title}" loading="lazy" />
        </figure>` : ""}
      </header>

      ${opts.flashMessage ? flash(opts.flashMessage.text, opts.flashMessage.kind) : ""}

      <div class="programme__layout">
        <section class="programme__main" aria-labelledby="about-heading">
          <div class="block">
            <p class="block__overline">// 01 / OVERVIEW</p>
            <h2 id="about-heading" class="block__title">About this programme</h2>
            <p class="block__body">${p.description}</p>
          </div>

          <div class="block">
            <p class="block__overline">// 02 / STRUCTURE</p>
            <h2 id="modules-heading" class="block__title">Modules, year by year</h2>

            <div class="years" aria-labelledby="modules-heading">
              ${years.map((year) => {
                const rows = opts.modulesByYear.get(year) ?? [];
                return html`<header class="yearhead">
                    <span class="yearhead__num">Y${year}</span>
                    <span class="yearhead__line" aria-hidden="true"></span>
                    <span class="yearhead__count">${rows.length} module${rows.length === 1 ? "" : "s"}</span>
                  </header>
                  <ul class="moduletable">
                    ${rows.map((m) => {
                      const leader = opts.staffByModuleId.get(m.id);
                      const shared = opts.sharedByModuleId.get(m.id) ?? [];
                      return html`<li class="modulerow">
                        <span class="modulerow__code">${m.code}</span>
                        <span class="modulerow__title">
                          <span class="modulerow__title-text">${m.title}</span>
                          ${shared.length > 0 ? html`<span class="modulerow__shared">
                            <span class="modulerow__shared-label">also in:</span>
                            ${shared.map((s, i) => html`<a href="/programmes/${s.slug}">${s.title}</a>${i < shared.length - 1 ? ", " : ""}`)}
                          </span>` : ""}
                          ${m.image_url ? html`<img class="modulerow__thumb" src="${m.image_url}" alt="" loading="lazy" />` : ""}
                        </span>
                        <span class="modulerow__leader">${leader ? leader.name : "TBA"}</span>
                      </li>`;
                    })}
                  </ul>`;
              })}
            </div>
          </div>
        </section>

        <aside class="programme__aside">
          ${opts.leader
            ? html`<section class="sidecard sidecard--leader" aria-labelledby="leader-heading">
                <p class="sidecard__overline">// LEAD.${String(opts.leader.id).padStart(2, "0")}</p>
                <h2 id="leader-heading" class="sidecard__title">${opts.leader.name}</h2>
                <p class="sidecard__role">${opts.leader.title}</p>
                <p class="sidecard__body">${opts.leader.bio}</p>
              </section>`
            : ""}

          <section class="sidecard sidecard--interest" aria-labelledby="interest-heading">
            <p class="sidecard__overline sidecard__overline--accent">// FORM / IR</p>
            <h2 id="interest-heading" class="sidecard__title">Register your interest</h2>
            <p class="sidecard__body">No spam. We email when there's an open day, a deadline, or news on this programme.</p>
            <form class="interestform" action="/api/interest" method="post" data-enhance="interest" data-programme-id="${p.id}">
              ${csrfInput(opts.csrfToken)}
              <input type="hidden" name="programme_id" value="${p.id}" />
              <div class="field">
                <label for="i-name">Full name</label>
                <input id="i-name" name="name" type="text" required maxlength="120" />
              </div>
              <div class="field">
                <label for="i-email">Email</label>
                <input id="i-email" name="email" type="email" required maxlength="200" />
              </div>
              <button type="submit" class="btn btn--primary btn--block">Send →</button>
              <p class="interestform__status" data-interest-status hidden></p>
            </form>
          </section>
        </aside>
      </div>
    </article>`,
  });
}

export function withdrawConfirm(opts: {
  programmeTitle: string;
  token: string;
  csrfToken: string;
  done?: boolean;
  user?: ViewUser;
}): Html {
  return layout({
    title: "Withdraw interest",
    user: opts.user ?? null,
    body: opts.done
      ? html`<section class="section narrow">
          <span class="tag tag--accent">// CONFIRMED</span>
          <h1 class="h-block">Interest withdrawn</h1>
          <p>You will no longer receive emails about <strong>${opts.programmeTitle}</strong>.</p>
          <p><a href="/programmes" class="btn">Back to catalogue</a></p>
        </section>`
      : html`<section class="section narrow">
          <span class="tag">// CONFIRM</span>
          <h1 class="h-block">Withdraw your interest</h1>
          <p>Confirm to remove your registration for <strong>${opts.programmeTitle}</strong>.</p>
          <form action="/interest/withdraw/${opts.token}" method="post" class="stack">
            ${csrfInput(opts.csrfToken)}
            <button type="submit" class="btn btn--primary">Yes, withdraw</button>
            <a href="/programmes" class="btn btn--text">Cancel</a>
          </form>
        </section>`,
  });
}
