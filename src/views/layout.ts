import { html, Html } from "../lib/html.ts";

export interface LayoutOptions {
  title: string;
  description?: string;
  user?: { email: string; role: string } | null;
  body: Html;
  activeNav?: "home" | "programmes" | "admin";
  variant?: "default" | "admin" | "bare";
}

export function layout(opts: LayoutOptions): Html {
  const navLink = (href: string, label: string, key: string) =>
    html`<a href="${href}" class="${opts.activeNav === key ? "nav__link nav__link--active" : "nav__link"}">${label}</a>`;

  const year = new Date().getFullYear();
  const variant = opts.variant ?? "default";
  const bodyClass = variant === "admin" ? "is-admin" : variant === "bare" ? "is-bare" : "is-default";

  return html`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${opts.title} — Student Course Hub</title>
  <meta name="description" content="${opts.description ?? "Discover undergraduate and postgraduate programmes."}" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body class="${bodyClass}">
  <a class="skip-link" href="#main">Skip to main content</a>

  <header class="topbar" role="banner">
    <div class="topbar__inner">
      <a href="/" class="logo" aria-label="Student Course Hub home">
        <span class="logo__mark" aria-hidden="true">
          <span class="logo__bar"></span><span class="logo__bar"></span><span class="logo__bar"></span>
        </span>
        <span class="logo__text">
          <span class="logo__primary">Student/Course</span>
          <span class="logo__sub">// HUB.${year}</span>
        </span>
      </a>

      <div class="topbar__meta" aria-hidden="true">
        <span class="topbar__chip">VOL XXVII</span>
        <span class="topbar__chip topbar__chip--accent">CATALOGUE LIVE</span>
        <span class="topbar__time" id="topbar-time">${formatTimeLabel()}</span>
        <span class="topbar__chip">ED. 142</span>
      </div>

      <nav class="nav" aria-label="Primary">
        ${navLink("/", "Index", "home")}
        ${navLink("/programmes", "Programmes", "programmes")}
        ${opts.user
          ? navLink("/admin", opts.user.role === "admin" ? "Admin" : "Faculty", "admin")
          : html`<button type="button" class="nav__link nav__link--cta" data-open-rolepicker aria-haspopup="dialog" aria-controls="rolepicker">Sign in</button>`}
      </nav>
    </div>
    <div class="topbar__ticker" aria-hidden="true">
      <span>UNDERGRADUATE</span><span class="dot"></span>
      <span>POSTGRADUATE</span><span class="dot"></span>
      <span>OPEN DAYS</span><span class="dot"></span>
      <span>FACULTY</span><span class="dot"></span>
      <span>MODULES</span><span class="dot"></span>
      <span>REGISTER INTEREST</span>
    </div>
  </header>

  <main id="main" class="main" tabindex="-1">
    ${opts.body}
  </main>

  <footer class="endbar" role="contentinfo">
    <div class="endbar__grid">
      <div class="endbar__col">
        <p class="endbar__label">Index</p>
        <ul class="endbar__list">
          <li><a href="/">Home</a></li>
          <li><a href="/programmes">All programmes</a></li>
          <li><a href="/programmes?level=UG">Undergraduate</a></li>
          <li><a href="/programmes?level=PG">Postgraduate</a></li>
        </ul>
      </div>
      <div class="endbar__col">
        <p class="endbar__label">About</p>
        <ul class="endbar__list">
          <li>Hand-coded in Deno</li>
          <li>No build step</li>
          <li>Plain CSS, plain JS</li>
          <li>Server-rendered</li>
        </ul>
      </div>
      <div class="endbar__col endbar__col--big">
        <p class="endbar__label">Designed &amp; built by</p>
        <a class="endbar__sig" href="https://github.com/jeezdredd" rel="noopener" target="_blank">
          <span class="endbar__sig-name">Sevastyan Che</span>
          <span class="endbar__sig-handle">@jeezdredd ↗</span>
        </a>
        <p class="endbar__year">© ${year} — CTEC3705 coursework</p>
      </div>
    </div>
  </footer>

  ${opts.user ? "" : rolePicker()}

  <script type="module" src="/app.js"></script>
</body>
</html>`;
}

function rolePicker(): Html {
  return html`<div class="rolepicker" id="rolepicker" hidden role="dialog" aria-modal="true" aria-labelledby="rolepicker-title" aria-describedby="rolepicker-lede">
    <div class="rolepicker__backdrop" data-rolepicker-close aria-hidden="true"></div>
    <div class="rolepicker__panel" role="document">
      <header class="rolepicker__head">
        <span class="tag tag--accent">// SIGN IN</span>
        <button type="button" class="rolepicker__close" data-rolepicker-close aria-label="Close">×</button>
      </header>
      <h2 id="rolepicker-title" class="rolepicker__title">Who are <em class="hl">you</em>?</h2>
      <p id="rolepicker-lede" class="rolepicker__lede">Pick the role that fits. Most people don't need an account at all.</p>

      <div class="rolepicker__cards">
        <a class="rolepicker__card rolepicker__card--student" href="/programmes">
          <span class="rolepicker__card-num">01</span>
          <span class="rolepicker__card-tag">No sign-in</span>
          <h3 class="rolepicker__card-title">Prospective student</h3>
          <p class="rolepicker__card-body">Browse programmes, see who teaches each module, and register your interest. Updates land in your inbox.</p>
          <span class="rolepicker__card-cta">Open the catalogue →</span>
        </a>

        <a class="rolepicker__card rolepicker__card--faculty" href="/admin/login?role=faculty">
          <span class="rolepicker__card-num">02</span>
          <span class="rolepicker__card-tag">Staff login</span>
          <h3 class="rolepicker__card-title">Faculty / Teacher</h3>
          <p class="rolepicker__card-body">Sign in with your university credentials to view internal dashboards. Editing the catalogue is admin-only.</p>
          <span class="rolepicker__card-cta">Sign in →</span>
        </a>

        <a class="rolepicker__card rolepicker__card--admin" href="/admin/login?role=admin">
          <span class="rolepicker__card-num">03</span>
          <span class="rolepicker__card-tag">Editor</span>
          <h3 class="rolepicker__card-title">Administrator</h3>
          <p class="rolepicker__card-body">Manage programmes, modules, faculty, and the prospective-student mailing list. Restricted to authorised editors.</p>
          <span class="rolepicker__card-cta">Sign in →</span>
        </a>
      </div>

      <p class="rolepicker__note">
        <strong>Already registered interest?</strong>
        Use the unsubscribe link in your last confirmation email to manage or remove your subscription. No password needed.
      </p>
    </div>
  </div>`;
}

function formatTimeLabel(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}.${mm}.${dd}`;
}
