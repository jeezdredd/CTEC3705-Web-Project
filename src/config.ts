import "@std/dotenv/load";

const DEV_SESSION_FALLBACK = "dev-secret-change-me-please-change-me";
const isProduction = Deno.env.get("DENO_ENV") === "production";
const sessionSecret = Deno.env.get("SESSION_SECRET") ?? DEV_SESSION_FALLBACK;

if (isProduction && (sessionSecret === DEV_SESSION_FALLBACK || sessionSecret.includes("change-me") || sessionSecret.length < 32)) {
  throw new Error("SESSION_SECRET must be set to a strong value (>=32 chars) in production");
}

export const config = {
  port: Number(Deno.env.get("PORT") ?? 8000),
  sessionSecret,
  dbPath: Deno.env.get("DB_PATH") ?? "data/app.db",
  adminEmail: Deno.env.get("ADMIN_EMAIL") ?? "admin@example.com",
  adminPassword: Deno.env.get("ADMIN_PASSWORD") ?? "admin123",
  isProduction,
};
