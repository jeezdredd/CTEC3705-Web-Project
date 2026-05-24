import "./_env.ts";
import { assertEquals, assertStringIncludes } from "@std/assert";
import { teardown } from "./_setup.ts";
import { Application } from "@oak/oak";
import * as Programmes from "../src/models/programme.ts";
import * as Staff from "../src/models/staff.ts";
import { logger } from "../src/middleware/logger.ts";
import { securityHeaders } from "../src/middleware/security.ts";
import { errors } from "../src/middleware/errors.ts";
import { sessionMiddleware, type AppState } from "../src/middleware/session.ts";
import { csrfMiddleware } from "../src/middleware/csrf.ts";
import { mountRoutes } from "../src/routes.ts";

const app = new Application<AppState>({
  state: { user: null, session: null, csrfToken: "" } as AppState,
});
app.use(logger);
app.use(securityHeaders);
app.use(errors);
app.use(sessionMiddleware);
app.use(csrfMiddleware);
mountRoutes(app);

const leader = Staff.create("Public Tester", "Lead", "", null);
Programmes.create({
  slug: "msc-route-test",
  title: "MSc Route Test",
  level: "PG",
  summary: "Routes",
  description: "Detail",
  image_url: null,
  leader_staff_id: leader,
  published: true,
});

function fetchApp(req: Request) {
  return app.handle(req) as Promise<Response>;
}

Deno.test("GET / returns HTML with brand", async () => {
  const res = await fetchApp(new Request("http://x/"));
  assertEquals(res.status, 200);
  const text = await res.text();
  assertStringIncludes(text, "Student Course Hub");
  assertStringIncludes(text, "MSc Route Test");
});

Deno.test("GET /search returns JSON when Accept header asks for it", async () => {
  const res = await fetchApp(new Request("http://x/search?q=Route", { headers: { Accept: "application/json" } }));
  assertEquals(res.status, 200);
  assertEquals(res.headers.get("content-type")?.split(";")[0], "application/json");
  const data = await res.json();
  assertEquals(data.count, 1);
  assertEquals(data.programmes[0].slug, "msc-route-test");
});

Deno.test("GET /search returns HTML to a normal browser", async () => {
  const res = await fetchApp(new Request("http://x/search?q=Route"));
  assertEquals(res.status, 200);
  const text = await res.text();
  assertStringIncludes(text, "MSc Route Test");
});

Deno.test("Security headers are present", async () => {
  const res = await fetchApp(new Request("http://x/"));
  assertEquals(res.headers.get("x-content-type-options"), "nosniff");
  assertStringIncludes(res.headers.get("content-security-policy") ?? "", "default-src 'self'");
  await res.body?.cancel();
});

Deno.test("Unknown route returns 404", async () => {
  const res = await fetchApp(new Request("http://x/no-such-page"));
  assertEquals(res.status, 404);
  await res.body?.cancel();
});

globalThis.addEventListener("unload", teardown);
