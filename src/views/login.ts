import { html, Html } from "../lib/html.ts";
import { layout } from "./layout.ts";
import { csrfInput, flash, field } from "./components.ts";

export function loginPage(opts: { error?: string; csrfToken: string; email?: string; roleHint?: "admin" | "faculty" }): Html {
  const isFaculty = opts.roleHint === "faculty";
  const railTag = isFaculty ? "// FACULTY / STAFF" : "// 401 / RESTRICTED";
  const railText = isFaculty
    ? "Faculty area. Sign in with your staff credentials. Editing the catalogue is restricted to administrators."
    : "Editor area. Programmes, modules, faculty, mailing list. Authorised users only.";
  const railFoot = isFaculty ? "SCH · STAFF" : "SCH · ADMIN";
  const titleText = isFaculty ? "Faculty access" : "Editor access";
  const ledeText = isFaculty
    ? "Enter your staff credentials. If you only want to register interest in a programme, no sign-in is needed."
    : "Enter your credentials to manage the catalogue.";

  return layout({
    title: titleText,
    body: html`<section class="login">
      <aside class="login__rail" aria-hidden="true">
        <div class="login__rail-line"></div>
        <p class="login__rail-tag">${railTag}</p>
        <p class="login__rail-text">${railText}</p>
        <p class="login__rail-foot">${railFoot}</p>
      </aside>
      <div class="login__panel">
        <p class="login__crumb"><a href="/">← Back to home</a></p>
        <span class="tag tag--accent">// SIGN IN</span>
        <h1 class="h-block">${titleText}</h1>
        <p class="login__lede">${ledeText}</p>
        ${opts.error ? flash(opts.error, "error") : ""}
        <form method="post" action="/admin/login" class="stack" novalidate>
          ${csrfInput(opts.csrfToken)}
          ${field({ name: "email", label: "Email", type: "email", required: true, value: opts.email })}
          ${field({ name: "password", label: "Password", type: "password", required: true })}
          <button type="submit" class="btn btn--primary btn--block">Sign in →</button>
        </form>
        <p class="login__hint">Wrong door? <a href="/" data-open-rolepicker-link>Pick a different role</a> · or <a href="/programmes">browse without signing in</a>.</p>
      </div>
    </section>`,
  });
}
