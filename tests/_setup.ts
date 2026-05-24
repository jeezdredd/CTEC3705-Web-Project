import "./_env.ts";
import { migrate } from "../src/db/migrate.ts";
import { closeDb } from "../src/db/client.ts";

migrate();

export function teardown() {
  const path = Deno.env.get("DB_PATH")!;
  closeDb();
  try { Deno.removeSync(path); } catch { /* ignore */ }
  for (const ext of ["-journal", "-wal", "-shm"]) {
    try { Deno.removeSync(path + ext); } catch { /* ignore */ }
  }
}
