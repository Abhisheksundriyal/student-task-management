import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { BlobsServer } from "@netlify/blobs/server";
import { blobTasks, storageFetch } from "@/models/hostedTasks";

test("hosted workspaces keep independent lists and persist changes", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "studyflow-"));
  const server = new BlobsServer({ directory });
  try {
    const { port } = await server.start();
    const store = getStore({
      name: "test",
      fetch: storageFetch,
      siteID: "test-site",
      apiURL: "http://localhost:" + port,
      token: "local-only",
      consistency: "strong",
    });
    const first = blobTasks(store, "first", "2026-12-17");
    const second = blobTasks(store, "second", "2026-12-17");
    assert.equal((await first.getTasks()).length, 20);
    const task = await first.createTask({
      title: "Term paper",
      subject: "History",
      status: "To do",
      priority: "High",
      description: "",
      dueDate: "2027-01-31",
    });
    assert.equal(await second.getTask(task.id), undefined);
    assert.equal((await second.getTasks()).length, 20);
    await first.updateTask(task.id, { status: "Completed" });
    const returning = blobTasks(store, "first");
    assert.ok((await returning.getTask(task.id))?.completedAt);
    assert.equal(await returning.deleteTask(task.id), true);
    assert.equal(await first.getTask(task.id), undefined);
  } finally {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  }
});
