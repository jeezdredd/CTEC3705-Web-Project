Deno.env.set("DB_PATH", `data/test-${crypto.randomUUID()}.db`);
Deno.env.set("SESSION_SECRET", "test-secret-test-secret-test-secret-test");
Deno.env.set("PORT", "0");
