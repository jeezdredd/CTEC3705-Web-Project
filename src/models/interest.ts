import { db } from "../db/client.ts";
import { randomToken } from "../lib/crypto.ts";

export interface Interest {
  id: number;
  programme_id: number;
  email: string;
  name: string;
  token: string;
  created_at: string;
}

export interface InterestRow extends Interest {
  programme_title: string;
  programme_slug: string;
}

export function create(programmeId: number, email: string, name: string): Interest {
  const token = randomToken(24);
  db()
    .prepare("INSERT INTO interests (programme_id, email, name, token) VALUES (?, ?, ?, ?)")
    .run(programmeId, email, name, token);
  const id = Number(db().lastInsertRowId);
  return { id, programme_id: programmeId, email, name, token, created_at: new Date().toISOString() };
}

export function findByToken(token: string): InterestRow | undefined {
  return db()
    .prepare(
      `SELECT i.*, p.title AS programme_title, p.slug AS programme_slug
       FROM interests i JOIN programmes p ON p.id = i.programme_id
       WHERE i.token = ?`,
    )
    .get<InterestRow>(token);
}

export function deleteByToken(token: string): void {
  db().prepare("DELETE FROM interests WHERE token = ?").run(token);
}

export function deleteById(id: number): void {
  db().prepare("DELETE FROM interests WHERE id = ?").run(id);
}

export function listByProgramme(programmeId: number): Interest[] {
  return db()
    .prepare("SELECT * FROM interests WHERE programme_id = ? ORDER BY created_at DESC")
    .all<Interest>(programmeId);
}

export function listAll(): InterestRow[] {
  return db()
    .prepare(
      `SELECT i.*, p.title AS programme_title, p.slug AS programme_slug
       FROM interests i JOIN programmes p ON p.id = i.programme_id
       ORDER BY i.created_at DESC`,
    )
    .all<InterestRow>();
}

export function existsForProgramme(programmeId: number, email: string): boolean {
  const row = db()
    .prepare("SELECT 1 AS x FROM interests WHERE programme_id = ? AND email = ? LIMIT 1")
    .get<{ x: number }>(programmeId, email);
  return !!row;
}
