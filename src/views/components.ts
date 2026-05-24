import { html, Html, unsafe } from "../lib/html.ts";
import type { Programme } from "../models/programme.ts";

export function programmeCard(p: Programme, index?: number): Html {
  const levelLabel = p.level === "UG" ? "UNDERGRADUATE" : "POSTGRADUATE";
  const indexLabel = typeof index === "number" ? String(index + 1).padStart(2, "0") : String(p.id).padStart(2, "0");
  return html`<article class="card card--${p.level === "UG" ? "ug" : "pg"}" aria-labelledby="card-${p.id}">
    ${p.image_url
      ? html`<div class="card__media"><img src="${p.image_url}" alt="" loading="lazy" /></div>`
      : html`<div class="card__media card__media--empty" aria-hidden="true">
          <span class="card__media-glyph">${p.level === "UG" ? "UG" : "PG"}</span>
        </div>`}
    <header class="card__head">
      <span class="card__num">${indexLabel}</span>
      <span class="card__level">${levelLabel}</span>
    </header>
    <h3 class="card__title" id="card-${p.id}">
      <a href="/programmes/${p.slug}">${p.title}</a>
    </h3>
    <p class="card__summary">${p.summary}</p>
    <footer class="card__foot">
      <span class="card__cta-label">Read programme</span>
      <span class="card__cta-arrow" aria-hidden="true">→</span>
    </footer>
  </article>`;
}

export function programmeList(programmes: Programme[]): Html {
  if (programmes.length === 0) {
    return html`<p class="empty">No programmes match your search. <a href="/programmes">Reset →</a></p>`;
  }
  return html`<ul class="cardgrid">
    ${programmes.map((p, i) => html`<li class="cardgrid__item">${programmeCard(p, i)}</li>`)}
  </ul>`;
}

export function flash(message: string, kind: "info" | "error" | "success" = "info"): Html {
  return html`<div class="flash flash--${kind}" role="${kind === "error" ? "alert" : "status"}">${message}</div>`;
}

export function field(opts: {
  name: string;
  label: string;
  type?: string;
  value?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  textarea?: boolean;
}): Html {
  const id = `f-${opts.name}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedByParts = [opts.hint ? hintId : null, opts.error ? errorId : null].filter(Boolean) as string[];
  const describedBy = describedByParts.length ? describedByParts.join(" ") : null;
  const requiredAttr = opts.required ? unsafe(" required") : "";
  const describedByAttr = describedBy ? html` aria-describedby="${describedBy}"` : "";

  const control = opts.textarea
    ? html`<textarea id="${id}" name="${opts.name}" rows="6"${requiredAttr}${describedByAttr}>${opts.value ?? ""}</textarea>`
    : html`<input id="${id}" name="${opts.name}" type="${opts.type ?? "text"}" value="${opts.value ?? ""}"${requiredAttr}${describedByAttr} />`;

  return html`<div class="field ${opts.error ? "field--error" : ""}">
    <label for="${id}">${opts.label}${opts.required ? html`<span class="field__star" aria-hidden="true">*</span>` : ""}</label>
    ${control}
    ${opts.hint ? html`<p class="field__hint" id="${hintId}">${opts.hint}</p>` : ""}
    ${opts.error ? html`<p class="field__error" id="${errorId}" role="alert">${opts.error}</p>` : ""}
  </div>`;
}

export function csrfInput(token: string): Html {
  return html`<input type="hidden" name="_csrf" value="${token}" />`;
}

export function selectField(opts: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  value?: string;
  required?: boolean;
}): Html {
  const id = `f-${opts.name}`;
  const requiredAttr = opts.required ? unsafe(" required") : "";
  return html`<div class="field">
    <label for="${id}">${opts.label}${opts.required ? html`<span class="field__star" aria-hidden="true">*</span>` : ""}</label>
    <select id="${id}" name="${opts.name}"${requiredAttr}>
      ${opts.options.map((o) =>
        o.value === opts.value
          ? html`<option value="${o.value}" selected>${o.label}</option>`
          : html`<option value="${o.value}">${o.label}</option>`
      )}
    </select>
  </div>`;
}
