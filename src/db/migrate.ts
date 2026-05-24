import { db } from "./client.ts";
import { fromFileUrl, dirname, join } from "@std/path";

export function migrate() {
  const here = dirname(fromFileUrl(import.meta.url));
  const sql = Deno.readTextFileSync(join(here, "schema.sql"));
  db().exec(sql);
  console.log("[migrate] schema applied");
}

if (import.meta.main) {
  migrate();
}
