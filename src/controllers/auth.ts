import { Router } from "@oak/oak";
import * as Users from "../models/user.ts";
import { verifyPassword } from "../lib/crypto.ts";
import { loginUser, logoutUser, type AppState } from "../middleware/session.ts";
import { loginPage } from "../views/login.ts";
import { z, validate } from "../lib/validate.ts";
import { formData } from "../lib/body.ts";
import { rateLimit } from "../middleware/ratelimit.ts";

export const authRouter = new Router<AppState>();

const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

authRouter.get("/admin/login", (ctx) => {
  if (ctx.state.user && ctx.state.user.role === "admin") {
    ctx.response.redirect("/admin");
    return;
  }
  const roleParam = ctx.request.url.searchParams.get("role");
  const roleHint = roleParam === "faculty" || roleParam === "admin" ? roleParam : undefined;
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = String(loginPage({ csrfToken: ctx.state.csrfToken, roleHint }));
});

authRouter.post("/admin/login", rateLimit({ key: "login", limit: 10, windowMs: 60_000 }), async (ctx) => {
  const fd = await formData(ctx);
  const result = validate(LoginSchema, Object.fromEntries(fd.entries()));
  if (!result.ok) {
    ctx.response.status = 400;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(loginPage({
      csrfToken: ctx.state.csrfToken,
      error: Object.values(result.errors)[0],
      email: fd.get("email") ?? "",
    }));
    return;
  }

  const user = Users.findByEmail(result.data.email);
  const ok = user && (await verifyPassword(result.data.password, user.password_hash));
  if (!user || !ok) {
    ctx.response.status = 401;
    ctx.response.type = "text/html; charset=utf-8";
    ctx.response.body = String(loginPage({
      csrfToken: ctx.state.csrfToken,
      error: "Email or password is incorrect.",
      email: result.data.email,
    }));
    return;
  }

  await loginUser(ctx, user.id);
  const next = ctx.request.url.searchParams.get("next");
  ctx.response.redirect(next && next.startsWith("/") ? next : (user.role === "admin" ? "/admin" : "/"));
});

authRouter.post("/admin/logout", async (ctx) => {
  await formData(ctx);
  await logoutUser(ctx);
  ctx.response.redirect("/");
});
