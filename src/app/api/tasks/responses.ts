import type { NextRequest } from "next/server";
import { allowedOrigin, currentUser, sessionCookie } from "@/lib/auth";
import { taskRepository, type TaskRepository } from "@/models/Task";
import type { z } from "zod";

export function notFound() {
  return Response.json({ error: "Task not found." }, { status: 404 });
}

export async function handleRequest(
  request: NextRequest,
  operation: (tasks: TaskRepository) => Response | Promise<Response>,
) {
  try {
    if (request.method !== "GET" && !allowedOrigin(request)) {
      return Response.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const username = await currentUser(request.cookies.get(sessionCookie)?.value);
    if (!username)
      return Response.json(
        { error: "Please log in again." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
    const response = await operation(await taskRepository(username, request));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return Response.json(
      { error: "Could not access your tasks. Please try again." },
      { status: 500 },
    );
  }
}

export async function withInput<T>(
  request: Request,
  schema: z.ZodType<T>,
  save: (input: T) => Response | Promise<Response>,
) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "Expected application/json." }, { status: 415 });
  }
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const result = schema.safeParse(json);
  if (!result.success)
    return Response.json(
      { error: result.error.issues[0].message, fields: result.error.flatten().fieldErrors },
      { status: 422 },
    );
  return save(result.data);
}
