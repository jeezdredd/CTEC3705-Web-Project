import { html, Html } from "../lib/html.ts";
import { layout } from "./layout.ts";

interface ErrorOptions {
  status: number;
  title: string;
  message: string;
  hint?: string;
  showSearch?: boolean;
  detail?: string;
}

const PRESETS: Record<number, { title: string; message: string; hint?: string; showSearch?: boolean }> = {
  400: {
    title: "Bad request",
    message: "Server could not parse the request. The form may have been malformed.",
    hint: "Reload the previous page and try again.",
  },
  401: {
    title: "Sign-in required",
    message: "This area is for authorised editors. Sign in to continue.",
  },
  403: {
    title: "Forbidden",
    message: "Your account does not have permission to view this page.",
    hint: "Talk to an administrator if you think this is wrong.",
  },
  404: {
    title: "Not found",
    message: "The page you asked for is not in the catalogue.",
    hint: "It may have been unpublished, or the link may be wrong.",
    showSearch: true,
  },
  429: {
    title: "Too many requests",
    message: "Slow down. Try again in a minute.",
  },
  500: {
    title: "Server error",
    message: "Something broke on our side. The team has been notified by the request log.",
    hint: "Try again in a moment.",
  },
};

function withDefaults(opts: { status: number; title?: string; message?: string; hint?: string; showSearch?: boolean; detail?: string }): ErrorOptions {
  const preset = PRESETS[opts.status] ?? PRESETS[500];
  return {
    status: opts.status,
    title: opts.title ?? preset.title,
    message: opts.message ?? preset.message,
    hint: opts.hint ?? preset.hint,
    showSearch: opts.showSearch ?? preset.showSearch ?? false,
    detail: opts.detail,
  };
}

export function errorView(input: { status: number; title?: string; message?: string; hint?: string; showSearch?: boolean; detail?: string; user?: { email: string; role: string } | null }): Html {
  const o = withDefaults(input);
  const code = String(o.status);
  return layout({
    title: `${o.status} — ${o.title}`,
    user: input.user ?? null,
    body: html`<section class="errpage">
      <p class="crumb"><a href="/">← Back to home</a></p>
      <div class="errpage__head">
        <span class="tag tag--accent">// ERR.${code}</span>
        <span class="tag">SCH/SYS</span>
      </div>
      <p class="errpage__code" aria-hidden="true">${code}</p>
      <h1 class="errpage__title">${o.title}.</h1>
      <p class="errpage__msg">${o.message}</p>
      ${o.hint ? html`<p class="errpage__hint">${o.hint}</p>` : ""}
      ${o.detail ? html`<pre class="errpage__detail"><code>${o.detail}</code></pre>` : ""}

      ${o.showSearch ? html`<form class="errpage__search" role="search" action="/search" method="get">
        <label for="err-q" class="visually-hidden">Search programmes</label>
        <span class="errpage__search-prefix" aria-hidden="true">→</span>
        <input id="err-q" name="q" type="search" placeholder="Search the catalogue…" autocomplete="off" />
        <button type="submit" class="searchbox__btn">Search</button>
      </form>` : ""}

      <div class="errpage__actions">
        <a class="btn btn--primary" href="/programmes">Open catalogue</a>
        <a class="btn" href="/">Home</a>
      </div>

      <p class="errpage__foot">If the problem persists, log it for the maintainers.</p>
    </section>`,
  });
}
