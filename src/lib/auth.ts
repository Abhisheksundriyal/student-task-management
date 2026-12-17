import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getSession, removeSession, saveSession } from "@/models/Account";
import { blobStore } from "./blobs";

const hosted = process.env.TASK_STORAGE === "netlify";
export const sessionCookie = hosted ? "__Host-studyflow-session" : "studyflow-session";
export const cookieOptions = {
  httpOnly: true,
  secure: hosted,
  path: "/",
  sameSite: "lax",
  maxAge: 30 * 24 * 60 * 60,
} as const;

export const credentials = z.strictObject({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9][a-z0-9_-]{2,29}$/,
      "Use 3–30 letters, numbers, underscores or hyphens. Start with a letter or number.",
    ),
  password: z
    .string()
    .min(10, "Use at least 10 characters for your password.")
    .max(128)
    .refine(
      (value) => value.trim().length > 0,
      "Choose a password that contains more than spaces.",
    ),
});

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt);
  return salt + ":" + key.toString("hex");
}

export async function matchesPassword(password: string, hash?: string) {
  // Do the same work for an unknown username.
  const [salt, expected] = (hash ?? "").split(":");
  const actual = await derive(password, salt || "missing-account");
  return !!expected && timingSafeEqual(actual, Buffer.from(expected, "hex"));
}

const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export async function startSession(username: string) {
  const token = randomBytes(32).toString("hex");
  await saveSession(digest(token), { username, expires: Date.now() + cookieOptions.maxAge * 1000 });
  return token;
}

export async function currentUser(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await getSession(digest(token));
  if (!session || session.expires <= Date.now()) return null;
  return session.username;
}

export async function endSession(token?: string) {
  if (token) await removeSession(digest(token));
}

export function allowedOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  // Next normalizes loopback URLs to localhost. The Host header preserves 127.0.0.1.
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  return origin === (hosted ? "https:" : url.protocol) + "//" + host;
}

// Persist a short login/signup budget across Netlify function invocations.
export async function allowAttempt(request: Request) {
  if (!hosted) return true; // The development server listens on loopback only.
  const store = blobStore("studyflow-limits");
  const ip = request.headers.get("x-nf-client-connection-ip") || "unknown";
  const key = digest(ip);
  const now = Date.now();
  for (let i = 0; i < 4; i++) {
    const record = await store.getWithMetadata(key, { type: "json" });
    const limit =
      record && record.data.until > now ? record.data : { count: 0, until: now + 60000 };
    if (limit.count >= 20) return false;
    limit.count++;
    const condition = record ? { onlyIfMatch: record.etag } : { onlyIfNew: true };
    if ((await store.setJSON(key, limit, condition)).modified) return true;
  }
  return false;
}
