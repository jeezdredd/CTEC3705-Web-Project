import { Application } from "@oak/oak";
import { config } from "./config.ts";
import { migrate } from "./db/migrate.ts";
import { logger } from "./middleware/logger.ts";
import { securityHeaders } from "./middleware/security.ts";
import { errors } from "./middleware/errors.ts";
import { staticFiles } from "./middleware/static.ts";
import { sessionMiddleware, type AppState } from "./middleware/session.ts";
import { csrfMiddleware } from "./middleware/csrf.ts";
import { mountRoutes } from "./routes.ts";
import * as Sessions from "./models/session.ts";

migrate();

const app = new Application<AppState>({
  state: { user: null, session: null, csrfToken: "" } as AppState,
});

app.use(logger);
app.use(securityHeaders);
app.use(errors);
app.use(staticFiles);
app.use(sessionMiddleware);
app.use(csrfMiddleware);
mountRoutes(app);

setInterval(() => {
  try {
    Sessions.purgeExpired();
  } catch (err) {
    console.error("[session-gc]", err);
  }
}, 60 * 60 * 1000);

console.log(`Server listening on http://localhost:${config.port}`);
await app.listen({ port: config.port });
