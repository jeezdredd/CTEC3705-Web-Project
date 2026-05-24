import { db } from "../db/client.ts";

export type Level = "UG" | "PG";

export interface Programme {
  id: number;
  slug: string;
  title: string;
  level: Level;
  summary: string;
  description: string;
  image_url: string | null;
  leader_staff_id: number | null;
  published: number;
  created_at: string;
  updated_at: string;
}

export function listPublic(level?: Level): Programme[] {
  if (level) {
    return db()
      .prepare("SELECT * FROM programmes WHERE published = 1 AND level = ? ORDER BY title")
      .all<Programme>(level);
  }
  return db()
    .prepare("SELECT * FROM programmes WHERE published = 1 ORDER BY title")
    .all<Programme>();
}

export function search(q: string, level?: Level): Programme[] {
  const term = `%${q}%`;
  if (level) {
    return db()
      .prepare(
        `SELECT * FROM programmes
         WHERE published = 1 AND level = ?
           AND (title LIKE ? OR summary LIKE ? OR description LIKE ?)
         ORDER BY title`,
      )
      .all<Programme>(level, term, term, term);
  }
  return db()
    .prepare(
      `SELECT * FROM programmes
       WHERE published = 1
         AND (title LIKE ? OR summary LIKE ? OR description LIKE ?)
       ORDER BY title`,
    )
    .all<Programme>(term, term, term);
}

export function listAll(): Programme[] {
  return db().prepare("SELECT * FROM programmes ORDER BY title").all<Programme>();
}

export function findBySlug(slug: string): Programme | undefined {
  return db().prepare("SELECT * FROM programmes WHERE slug = ?").get<Programme>(slug);
}

export function findById(id: number): Programme | undefined {
  return db().prepare("SELECT * FROM programmes WHERE id = ?").get<Programme>(id);
}

export interface ProgrammeInput {
  slug: string;
  title: string;
  level: Level;
  summary: string;
  description: string;
  image_url: string | null;
  leader_staff_id: number | null;
  published: boolean;
}

export function create(input: ProgrammeInput): number {
  db()
    .prepare(
      `INSERT INTO programmes (slug, title, level, summary, description, image_url, leader_staff_id, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.slug,
      input.title,
      input.level,
      input.summary,
      input.description,
      input.image_url,
      input.leader_staff_id,
      input.published ? 1 : 0,
    );
  return Number(db().lastInsertRowId);
}

export function update(id: number, input: ProgrammeInput): void {
  db()
    .prepare(
      `UPDATE programmes
       SET slug = ?, title = ?, level = ?, summary = ?, description = ?,
           image_url = ?, leader_staff_id = ?, published = ?, updated_at = datetime('now')
       WHERE id = ?`,
    )
    .run(
      input.slug,
      input.title,
      input.level,
      input.summary,
      input.description,
      input.image_url,
      input.leader_staff_id,
      input.published ? 1 : 0,
      id,
    );
}

export function setPublished(id: number, published: boolean): void {
  db()
    .prepare("UPDATE programmes SET published = ?, updated_at = datetime('now') WHERE id = ?")
    .run(published ? 1 : 0, id);
}

export function remove(id: number): void {
  db().prepare("DELETE FROM programmes WHERE id = ?").run(id);
}
