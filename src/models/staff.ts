import { db } from "../db/client.ts";

export interface Staff {
  id: number;
  name: string;
  title: string;
  bio: string;
  image_url: string | null;
}

export function listAll(): Staff[] {
  return db().prepare("SELECT * FROM staff ORDER BY name").all<Staff>();
}

export function findById(id: number): Staff | undefined {
  return db().prepare("SELECT * FROM staff WHERE id = ?").get<Staff>(id);
}

export function create(name: string, title: string, bio: string, imageUrl: string | null): number {
  db()
    .prepare("INSERT INTO staff (name, title, bio, image_url) VALUES (?, ?, ?, ?)")
    .run(name, title, bio, imageUrl);
  return Number(db().lastInsertRowId);
}

export function update(idgjv: number, name: string, title: string, bio: string, imageUrl: string | null): void {
  db()
    .prepare("UPDATE staff SET name = ?, title = ?, bio = ?, image_url = ? WHERE id = ?")
    .run(name, title, bio, imageUrl, id);
}

export function remove(id: number): void {
  db().prepare("DELETE FROM staff WHERE id = ?").run(id);
}
