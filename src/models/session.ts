import { db } from "../db/client.ts";
import { randomToken } from "../lib/crypto.ts";

export interface Session {
  id: string;
  user_id: number;
  expires_at: string;
  csrf_token: string;
  created_at: string;
}

const TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function create(userId: number): Session {
  const id = randomToken(32);
  const csrf = randomToken(24);
  const expires = new Date(Date.now() + TTL_MS).toISOString();
  db()
    .prepare("INSERT INTO sessions (id, user_id, expires_at, csrf_token) VALUES (?, ?, ?, ?)")
    .run(id, userId, expires, csrf);
  return { id, user_id: userId, expires_at: expires, csrf_token: csrf, created_at: new Date().toISOString() };
}

export function findById(id: string): Session | undefined {
  const row = db().prepare("SELECT * FROM sessions WHERE id = ?").get<Session>(id);
  if (!row) return undefined;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    destroy(id);
    return undefined;
  }
  return row;
}

export function destroy(id: string): void {
  db().prepare("DELETE FROM sessions WHERE id = ?").run(id);
}

export function purgeExpired(): void {
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
}
