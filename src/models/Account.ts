import { blobStore } from "@/lib/blobs";

type Session = { username: string; expires: number };
const hosted = process.env.TASK_STORAGE === "netlify";

async function local() {
  return (await import("@/lib/db")).getDb();
}

export async function addAccount(username: string, passwordHash: string) {
  if (hosted) {
    const users = blobStore("studyflow-accounts");
    return (await users.setJSON(username, { passwordHash }, { onlyIfNew: true })).modified;
  }
  const db = await local();
  return (
    db
      .prepare("INSERT OR IGNORE INTO users (username, passwordHash) VALUES (?, ?)")
      .run(username, passwordHash).changes === 1
  );
}

export async function getPasswordHash(username: string): Promise<string | undefined> {
  if (hosted) {
    const user = await blobStore("studyflow-accounts").get(username, { type: "json" });
    return user?.passwordHash;
  }
  const db = await local();
  return db.prepare("SELECT passwordHash FROM users WHERE username=?").get(username)
    ?.passwordHash as string | undefined;
}

export async function saveSession(hash: string, session: Session) {
  if (hosted) {
    await blobStore("studyflow-sessions").setJSON(hash, session);
  } else {
    const db = await local();
    db.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
    db.prepare("INSERT INTO sessions (tokenHash, username, expires) VALUES (?, ?, ?)").run(
      hash,
      session.username,
      session.expires,
    );
  }
}

export async function getSession(hash: string): Promise<Session | null | undefined> {
  if (hosted) return blobStore("studyflow-sessions").get(hash, { type: "json" });
  const db = await local();
  return db.prepare("SELECT username, expires FROM sessions WHERE tokenHash=?").get(hash) as
    Session | undefined;
}

export async function removeSession(hash: string) {
  if (hosted) {
    await blobStore("studyflow-sessions").delete(hash);
  } else {
    const db = await local();
    db.prepare("DELETE FROM sessions WHERE tokenHash=?").run(hash);
  }
}
