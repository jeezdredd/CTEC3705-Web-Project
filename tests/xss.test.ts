import { assertEquals, assertStringIncludes } from "@std/assert";
import { html, escape, unsafe } from "../src/lib/html.ts";

Deno.test("escape() encodes HTML special chars", () => {
  assertEquals(escape("<script>alert(1)</script>"), "&lt;script&gt;alert(1)&lt;/script&gt;");
  assertEquals(escape(`"&'<>`), "&quot;&amp;&#39;&lt;&gt;");
  assertEquals(escape(null), "");
  assertEquals(escape(undefined), "");
  assertEquals(escape(42), "42");
});

Deno.test("html`` tag escapes user-supplied interpolations", () => {
  const userInput = `<script>alert("pwn")</script>`;
  const out = String(html`<p>Hello ${userInput}</p>`);
  assertEquals(out, `<p>Hello &lt;script&gt;alert(&quot;pwn&quot;)&lt;/script&gt;</p>`);
});

Deno.test("html`` tag preserves raw fragments via unsafe()", () => {
  const trusted = unsafe(`<strong>safe</strong>`);
  const out = String(html`<p>${trusted}</p>`);
  assertEquals(out, `<p><strong>safe</strong></p>`);
});

Deno.test("html`` tag escapes attribute interpolations", () => {
  const evil = `" onerror="alert(1)`;
  const out = String(html`<img alt="${evil}" />`);
  assertStringIncludes(out, "&quot; onerror=&quot;alert(1)");
});
