import { NextRequest } from "next/server";
import { startSession, sessionCookie } from "@/lib/auth";
import { addAccount } from "@/models/Account";
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { GET as list, POST } from "@/app/api/tasks/route";
import { GET, PUT, PATCH, DELETE } from "@/app/api/tasks/[id]/route";
import { shiftDate, relativeDate } from "@/features/tasks/dates";
import { byDeadline, overdue, subjectList } from "@/features/tasks/helpers";
import { demoTasks } from "@/models/demo";

process.env.DATABASE_PATH = ":memory:";
process.env.SEED_DEMO = "false";
const url = "http://localhost/api/tasks";
let cookie: string;
before(async () => {
  await addAccount("tester", "unused");
  cookie = sessionCookie + "=" + (await startSession("tester"));
});
const signedIn = (url: string, init: ConstructorParameters<typeof NextRequest>[1] = {}) => {
  const headers = new Headers(init.headers);
  headers.set("cookie", cookie);
  return new NextRequest(url, { ...init, headers });
};
const request = (body: unknown, method = "POST") =>
  signedIn(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
const input = {
  title: "  Physics lab ",
  priority: "High",
  subject: "Physics",
  description: "Bring notes",
  status: "To do",
  dueDate: "2028-02-29",
};

test("rejects invalid fields, unknown keys and malformed JSON", async () => {
  for (const bad of [
    { dueDate: "2027-02-29" },
    { title: " " },
    { subject: "" },
    { priority: "hi" },
    { status: "Done" },
    { id: "new" },
    { description: "x".repeat(3001) },
  ]) {
    assert.equal((await POST(request({ ...input, ...bad }))).status, 422);
  }
  assert.equal((await POST(signedIn(url, { method: "POST", body: "{" }))).status, 415);
  assert.equal(
    (
      await POST(
        signedIn(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{",
        }),
      )
    ).status,
    400,
  );
  assert.deepEqual(await (await list(signedIn(url))).json(), []);
});

test("task lifecycle via the route handlers using in-memory SQLite", async () => {
  const created = await POST(request(input));
  assert.equal(created.status, 201);
  const task = await created.json();
  assert.equal(task.title, "Physics lab");
  assert.equal(created.headers.get("Location"), "/api/tasks/" + task.id);
  const ctx = { params: Promise.resolve({ id: task.id }) };
  const req = signedIn(url + "/" + task.id);
  assert.deepEqual(await (await GET(req, ctx)).json(), task);
  assert.deepEqual(await (await list(signedIn(url))).json(), [task]);
  assert.equal((await PATCH(request({}, "PATCH"), ctx)).status, 422);
  assert.equal((await PUT(request({ title: "Partial" }, "PUT"), ctx)).status, 422);
  const done = await (await PATCH(request({ status: "Completed" }, "PATCH"), ctx)).json();
  assert.ok(done.completedAt);
  assert.equal(done.subject, "Physics");
  const changed = await (await PUT(request({ ...input, title: "Reopened" }, "PUT"), ctx)).json();
  assert.equal(changed.completedAt, null);
  assert.equal(changed.title, "Reopened");
  assert.equal((await DELETE(req, ctx)).status, 204);
  assert.equal((await GET(req, ctx)).status, 404);
  assert.equal((await DELETE(req, ctx)).status, 404);
  assert.equal((await PATCH(request({ title: "Missing" }, "PATCH"), ctx)).status, 404);
  assert.deepEqual(await (await list(signedIn(url))).json(), []);
});
test("calendar rollover and dashboard filters", () => {
  assert.equal(shiftDate("2026-12-31", 1), "2027-01-01");
  assert.equal(relativeDate("2028-02-29", "2028-03-01"), "Yesterday");
  const tasks = demoTasks("2026-12-17");
  assert.equal(tasks.filter((t) => overdue(t, "2026-12-17")).length, 2);
  assert.equal(subjectList(tasks).length, 5);
  assert.equal(tasks.sort(byDeadline)[0].dueDate, "2026-12-15");
});
