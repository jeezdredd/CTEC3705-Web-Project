import { db } from "../db/client.ts";
import { hashPassword } from "../lib/crypto.ts";

export type Role = "admin" | "staff";

export interface User {
  id: number;
  email: string;
  password_hash: string;
  role: Role;
  created_at: string;
}

export function findByEmail(email: string): User | undefined {
  return db().prepare("SELECT * FROM users WHERE email = ?").get<User>(email);
}

export function findById(id: number): User | undefined {
  return db().prepare("SELECT * FROM users WHERE id = ?").get<User>(id);
}

export async function create(email: string, password: string, role: Role): Promise<number> {
  const hash = await hashPassword(password);
  const stmt = db().prepare("INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)");
  stmt.run(email, hash, role);
  return Number(db().lastInsertRowId);
}
