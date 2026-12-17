import { NextRequest, NextResponse } from "next/server";
import { addAccount, getPasswordHash } from "@/models/Account";
import { importLegacyTasks, legacyCookie } from "@/models/hostedTasks";
import {
  allowedOrigin,
  allowAttempt,
  cookieOptions,
  credentials,
  currentUser,
  endSession,
  hashPassword,
  matchesPassword,
  sessionCookie,
  startSession,
} from "@/lib/auth";

function reply(status: number, error?: string) {
  return NextResponse.json(error ? { error } : { ok: true }, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  if (!allowedOrigin(request)) return reply(403, "Please use the Studyflow website.");
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply(415, "Expected application/json.");
  }
  const token = request.cookies.get(sessionCookie)?.value;
  try {
    if (action === "logout") {
      await endSession(token);
      const response = reply(200);
      response.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
      return response;
    }
    if (action === "import" && process.env.TASK_STORAGE === "netlify") {
      const username = await currentUser(token);
      if (!username) return reply(401, "Please log in again.");
      const imported = await importLegacyTasks(username, request.cookies.get(legacyCookie)?.value);
      if (!imported) return reply(404, "This browser has no previous tasks to import.");
      const response = reply(200);
      response.cookies.set(legacyCookie, "", { ...cookieOptions, maxAge: 0 });
      return response;
    }
    if (action !== "signup" && action !== "login") return reply(404, "Unknown action.");
    const input = credentials.safeParse(await request.json().catch(() => null));
    if (!input.success) return reply(422, input.error.issues[0].message);
    if (!(await allowAttempt(request)))
      return reply(429, "Too many attempts. Try again in a minute.");
    const { username, password } = input.data;
    if (action === "signup") {
      if (username === "student" || !(await addAccount(username, await hashPassword(password)))) {
        return reply(409, "That username is taken. Try another one.");
      }
    } else if (!(await matchesPassword(password, await getPasswordHash(username)))) {
      return reply(401, "Incorrect username or password.");
    }
    const session = await startSession(username);
    await endSession(token);
    const response = reply(action === "signup" ? 201 : 200);
    response.cookies.set(sessionCookie, session, cookieOptions);
    return response;
  } catch {
    return reply(503, "Studyflow could not complete your request. Please try again.");
  }
}
