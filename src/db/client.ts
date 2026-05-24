import { Database } from "@db/sqlite";
import { config } from "../config.ts";
import { dirname } from "@std/path";

let _db: Database | null = null;

export function db(): Database {
  if (_db) return _db;
  Deno.mkdirSync(dirname(config.dbPath), { recursive: true });
  _db = new Database(config.dbPath);
  _db.exec("PRAGMA foreign_keys = ON;");
  _db.exec("PRAGMA journal_mode = WAL;");
  return _db;
}

export function closeDb() {
  if (_db) {
    _db.close();
    _db = null;
  }
}
