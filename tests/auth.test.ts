import "./_env.ts";
import { assertEquals, assertStringIncludes } from "@std/assert";
import { teardown } from "./_setup.ts";
import { Application } from "@oak/oak";
import { logger } from "../src/middleware/logger.ts";
import { securityHeaders } from "../src/middleware/security.ts";
import { errors } from "../src/middleware/errors.ts";
import { sessionMiddleware, type AppState, loginUser } from "../src/middleware/session.ts";
import { csrfMiddleware } from "../src/middleware/csrf.ts";
import { mountRoutes } from "../src/routes.ts";
import * as Users from "../src/models/user.ts";

const app = new Application<AppState>({
  state: { user: null, session: null, csrfToken: "" } as AppState,
});
app.use(logger);
app.use(securityHeaders);
app.use(errors);
app.use(sessionMiddleware);
app.use(csrfMiddleware);
mountRoutes(app);

const adminId = await Users.create("admin@test.local", "test-pass", "admin");
const staffId = await Users.create("staff@test.local", "test-pass", "staff");

async function makeAdminCookie(userId: number) {
  const headers = new Headers();
  const ctx = {
    cookies: {
      _set: [] as string[],
      set(name: string, value: string, _opts: unknown) {
        headers.append("set-cookie", `${name}=${encodeURIComponent(value)}; Path=/`);
        return Promise.resolve();
      },
      delete() {
        return Promise.resolve();
      },
    },
  } as unknown as Parameters<typeof loginUser>[0];
  await loginUser(ctx, userId);
  return headers.get("set-cookie") ?? "";
}

function fetchApp(req: Request): Promise<Response> {
  return app.handle(req) as Promise<Response>;
}

Deno.test("anonymous request to /admin redirects to login", async () => {
  const res = await fetchApp(new Request("http://x/admin"));
  assertEquals(res.status, 302);
  const loc = res.headers.get("location") ?? "";
  assertStringIncludes(loc, "/admin/login");
  await res.body?.cancel();
});

Deno.test("staff role gets 403 on /admin", async () => {
  const cookie = await makeAdminCookie(staffId);
  const res = await fetchApp(new Request("http://x/admin", { headers: { cookie } }));
  assertEquals(res.status, 403);
  await res.body?.cancel();
});

Deno.test("admin role can access /admin", async () => {
  const cookie = await makeAdminCookie(adminId);
  const res = await fetchApp(new Request("http://x/admin", { headers: { cookie } }));
  assertEquals(res.status, 200);
  const text = await res.text();
  assertStringIncludes(text, "Dashboard");
});

Deno.test("POST /admin/programmes without CSRF gets 403", async () => {
  const cookie = await makeAdminCookie(adminId);
  const res = await fetchApp(new Request("http://x/admin/programmes", {
    method: "POST",
    headers: { cookie, "content-type": "application/x-www-form-urlencoded" },
    body: "title=hi",
  }));
  assertEquals(res.status, 403);
  await res.body?.cancel();
});

globalThis.addEventListener("unload", teardown);
