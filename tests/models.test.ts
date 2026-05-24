import "./_env.ts";
import { assertEquals, assert } from "@std/assert";
import { teardown } from "./_setup.ts";
import * as Programmes from "../src/models/programme.ts";
import * as Modules from "../src/models/module.ts";
import * as Staff from "../src/models/staff.ts";
import * as Interests from "../src/models/interest.ts";
import { db } from "../src/db/client.ts";

Deno.test("programme parametrised search resists SQL injection", async (t) => {
  const staffId = Staff.create("Test", "Lead", "", null);
  const id = Programmes.create({
    slug: "ctest", title: "Cyber Test", level: "UG",
    summary: "Test", description: "", image_url: null,
    leader_staff_id: staffId, published: true,
  });

  await t.step("benign search returns the programme", () => {
    const rows = Programmes.search("Cyber");
    assertEquals(rows.length, 1);
  });

  await t.step("malicious payload is treated as literal text", () => {
    const rows = Programmes.search("'; DROP TABLE programmes;--");
    assertEquals(rows.length, 0);
    const stillThere = Programmes.findById(id);
    assert(stillThere, "programmes table must still exist");
    const tableRow = db().prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='programmes'",
    ).get<{ name: string }>();
    assertEquals(tableRow?.name, "programmes");
  });
});

Deno.test("interest token uniquely identifies a registration", () => {
  const staffId = Staff.create("Tester", "T", "", null);
  const id = Programmes.create({
    slug: "interest-test", title: "Interest", level: "PG",
    summary: "", description: "", image_url: null,
    leader_staff_id: staffId, published: true,
  });
  const i = Interests.create(id, "alice@example.com", "Alice");
  const found = Interests.findByToken(i.token);
  assertEquals(found?.email, "alice@example.com");
  Interests.deleteByToken(i.token);
  assertEquals(Interests.findByToken(i.token), undefined);
});

Deno.test("module assignment to programme works across years", () => {
  const staffId = Staff.create("Mod Staff", "Lecturer", "", null);
  const pid = Programmes.create({
    slug: "mods", title: "Mods", level: "UG",
    summary: "", description: "", image_url: null,
    leader_staff_id: staffId, published: true,
  });
  const m1 = Modules.create({ code: "M001", title: "M One", description: "", image_url: null, leader_staff_id: staffId });
  const m2 = Modules.create({ code: "M002", title: "M Two", description: "", image_url: null, leader_staff_id: staffId });
  Modules.assign(pid, m1, 1);
  Modules.assign(pid, m2, 2);
  const rows = Modules.listByProgramme(pid);
  assertEquals(rows.length, 2);
  assertEquals(rows[0].year, 1);
  assertEquals(rows[1].year, 2);
});

globalThis.addEventListener("unload", teardown);
