function getCookie(name) {
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith(name + "="))
    ?.split("=")[1];
}

function getCsrfToken() {
  const raw = getCookie("csrf");
  if (!raw) return "";
  return decodeURIComponent(raw).replace(/\.[^.]+$/, "");
}

function enhanceInterestForm() {
  const form = document.querySelector('form[data-enhance="interest"]');
  if (!form) return;
  const status = form.querySelector("[data-interest-status]");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fd = new FormData(form);
    const payload = {
      programme_id: Number(fd.get("programme_id")),
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
    };
    setStatus(status, "info", "Sending…");
    try {
      const res = await fetch("/api/interest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok === false) {
        const msg = (data.errors && Object.values(data.errors)[0]) || "Could not register interest.";
        setStatus(status, "error", String(msg));
        return;
      }
      form.reset();
      setStatus(status, "success", data.message || "Thanks for registering interest.");
    } catch (_err) {
      setStatus(status, "error", "Network error. Please try again.");
    }
  });
}

function setStatus(el, state, text) {
  if (!el) return;
  el.hidden = false;
  el.dataset.state = state;
  el.textContent = text;
}

function enhanceSearch() {
  const input = document.querySelector('input[type=search]#q');
  const results = document.getElementById("results");
  if (!input || !results) return;

  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const q = input.value.trim();
      const url = new URL("/programmes-partial", location.origin);
      if (q) url.searchParams.set("q", q);
      const level = new URLSearchParams(location.search).get("level");
      if (level) url.searchParams.set("level", level);
      try {
        const res = await fetch(url, { headers: { Accept: "text/html" } });
        if (!res.ok) return;
        results.innerHTML = await res.text();
      } catch (_) {
        // fall back: leave SSR results in place
      }
    }, 250);
  });
}

function enhanceConfirm() {
  document.querySelectorAll("[data-confirm]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      const message = form.getAttribute("data-confirm") || "Are you sure?";
      if (!confirm(message)) event.preventDefault();
    });
  });
}

function enhanceRolePicker() {
  const modal = document.getElementById("rolepicker");
  if (!modal) return;
  const triggers = document.querySelectorAll("[data-open-rolepicker], [data-open-rolepicker-link]");
  const closers = modal.querySelectorAll("[data-rolepicker-close]");
  let lastFocus = null;

  function focusables() {
    return modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
  }

  function open(trigger) {
    lastFocus = trigger ?? document.activeElement;
    modal.hidden = false;
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() => {
      const first = focusables()[0];
      if (first instanceof HTMLElement) first.focus();
    });
  }

  function close() {
    modal.hidden = true;
    document.documentElement.style.overflow = "";
    if (lastFocus instanceof HTMLElement) lastFocus.focus();
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      if (trigger.tagName === "A") event.preventDefault();
      open(trigger);
    });
  });

  closers.forEach((c) => {
    c.addEventListener("click", (event) => {
      event.preventDefault();
      close();
    });
  });

  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      const items = Array.from(focusables());
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  enhanceInterestForm();
  enhanceSearch();
  enhanceConfirm();
  enhanceRolePicker();
});
