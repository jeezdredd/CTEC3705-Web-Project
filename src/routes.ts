import { Application } from "@oak/oak";
import type { AppState } from "./middleware/session.ts";
import { publicRouter } from "./controllers/public.ts";
import { interestRouter } from "./controllers/interest.ts";
import { authRouter } from "./controllers/auth.ts";
import { adminRouter } from "./controllers/admin.ts";

export function mountRoutes(app: Application<AppState>) {
  for (const r of [publicRouter, interestRouter, authRouter, adminRouter]) {
    app.use(r.routes());
    app.use(r.allowedMethods());
  }
}
