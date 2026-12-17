import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { POST as auth } from "@/app/api/auth/[action]/route";
import { GET as list, POST } from "@/app/api/tasks/route";
import { GET, PATCH, DELETE } from "@/app/api/tasks/[id]/route";
import { getDb } from "@/lib/db";
import { getPasswordHash } from "@/models/Account";
import { allowedOrigin, sessionCookie } from "@/lib/auth";

process.env.DATABASE_PATH = ":memory:";
const password = randomBytes(16).toString("hex");
const request = (cookie = "", body?: object, method = body ? "POST" : "GET") =>
  new NextRequest("http://localhost/api/tasks", {
    headers: { cookie, "content-type": "application/json" },
    method,
    body: body && JSON.stringify(body),
  });
const account = (action: string, username: string, secret = password) =>
  auth(request("", { username, password: secret }), { params: Promise.resolve({ action }) });

async function authenticate(action: string, username: string) {
  const result = await account(action, username);
  assert.equal(result.status, action === "signup" ? 201 : 200);
  const cookie = result.cookies.get(sessionCookie);
  assert.ok(cookie?.httpOnly);
  assert.equal(cookie.sameSite, "lax");
  return sessionCookie + "=" + cookie.value;
}

test("same-origin form requests work on the development IP address", () => {
  const request = new NextRequest("http://127.0.0.1:3168/api/auth/login", {
    headers: {
      host: "127.0.0.1:3168",
      origin: "http://127.0.0.1:3168",
      "sec-fetch-site": "same-origin",
    },
  });
  assert.ok(allowedOrigin(request));
});
test("anonymous and cross-origin access are blocked", async () => {
  assert.equal((await list(request())).status, 401);
  assert.equal((await list(request("studyflow-session=bad"))).status, 401);
  assert.equal((await POST(request("", {}))).status, 401);
  const cross = request("", { username: "jane", password });
  cross.headers.set("origin", "https://example.org");
  assert.equal((await auth(cross, { params: Promise.resolve({ action: "signup" }) })).status, 403);
  assert.equal((await account("signup", "Student")).status, 409);
  assert.equal((await account("signup", "alice", "short")).status, 422);
});

test("different browsers share an account and other accounts cannot read, edit or delete its tasks", async () => {
  const a = await authenticate("signup", "Alice");
  assert.equal((await account("signup", "ALICE")).status, 409);
  assert.equal((await account("login", "alice", password + "x")).status, 401);
  const b = await authenticate("login", " alice ");
  const c = await authenticate("signup", "other");
  assert.notEqual(a, b);
  assert.ok(!(await getPasswordHash("alice"))?.includes(password));
  assert.notEqual(await getPasswordHash("other"), await getPasswordHash("alice"));
  assert.deepEqual(await (await list(request(a))).json(), []);
  const task = await (
    await POST(
      request(a, {
        title: "Essay",
        subject: "English",
        priority: "Medium",
        status: "To do",
        description: "",
        dueDate: "2027-07-11",
      }),
    )
  ).json();
  assert.ok(task.id);
  assert.deepEqual(await (await list(request(b))).json(), [task]);
  assert.deepEqual(await (await list(request(c))).json(), []);
  const context = { params: Promise.resolve({ id: task.id }) };
  assert.equal((await GET(request(c), context)).status, 404);
  assert.equal((await PATCH(request(c, { title: "Changed" }, "PATCH"), context)).status, 404);
  assert.equal((await DELETE(request(c, undefined, "DELETE"), context)).status, 404);
  assert.deepEqual(await (await GET(request(b), context)).json(), task);
  assert.equal(
    (await auth(request(a, {}), { params: Promise.resolve({ action: "logout" }) })).status,
    200,
  );
  assert.equal((await list(request(a))).status, 401);
  assert.equal((await list(request(b))).status, 200);
  getDb().exec("UPDATE sessions SET expires=0");
  assert.equal((await list(request(b))).status, 401);
});
