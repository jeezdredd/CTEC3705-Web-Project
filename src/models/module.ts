import { db } from "../db/client.ts";

export interface Module {
  id: number;
  code: string;
  title: string;
  description: string;
  image_url: string | null;
  leader_staff_id: number | null;
}

export interface ProgrammeModuleRow extends Module {
  year: number;
}

export function listAll(): Module[] {
  return db().prepare("SELECT * FROM modules ORDER BY code").all<Module>();
}

export function findById(id: number): Module | undefined {
  return db().prepare("SELECT * FROM modules WHERE id = ?").get<Module>(id);
}

export function listByProgramme(programmeId: number): ProgrammeModuleRow[] {
  return db()
    .prepare(
      `SELECT m.*, pm.year
       FROM programme_modules pm
       JOIN modules m ON m.id = pm.module_id
       WHERE pm.programme_id = ?
       ORDER BY pm.year, m.code`,
    )
    .all<ProgrammeModuleRow>(programmeId);
}

export function listProgrammesForModule(moduleId: number): { id: number; slug: string; title: string }[] {
  return db()
    .prepare(
      `SELECT DISTINCT p.id, p.slug, p.title
       FROM programme_modules pm
       JOIN programmes p ON p.id = pm.programme_id
       WHERE pm.module_id = ? AND p.published = 1
       ORDER BY p.title`,
    )
    .all<{ id: number; slug: string; title: string }>(moduleId);
}

export interface ModuleInput {
  code: string;
  title: string;
  description: string;
  image_url: string | null;
  leader_staff_id: number | null;
}

export function create(input: ModuleInput): number {
  db()
    .prepare(
      "INSERT INTO modules (code, title, description, image_url, leader_staff_id) VALUES (?, ?, ?, ?, ?)",
    )
    .run(input.code, input.title, input.description, input.image_url, input.leader_staff_id);
  return Number(db().lastInsertRowId);
}

export function update(id: number, input: ModuleInput): void {
  db()
    .prepare(
      "UPDATE modules SET code = ?, title = ?, description = ?, image_url = ?, leader_staff_id = ? WHERE id = ?",
    )
    .run(input.code, input.title, input.description, input.image_url, input.leader_staff_id, id);
}

export function remove(id: number): void {
  db().prepare("DELETE FROM modules WHERE id = ?").run(id);
}

export function assign(programmeId: number, moduleId: number, year: number): void {
  db()
    .prepare(
      "INSERT OR IGNORE INTO programme_modules (programme_id, module_id, year) VALUES (?, ?, ?)",
    )
    .run(programmeId, moduleId, year);
}

export function unassign(programmeId: number, moduleId: number, year: number): void {
  db()
    .prepare("DELETE FROM programme_modules WHERE programme_id = ? AND module_id = ? AND year = ?")
    .run(programmeId, moduleId, year);
}
