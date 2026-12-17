import type { NextRequest } from "next/server";
import { taskSchema } from "@/features/tasks/schemas/taskSchema";
import { handleRequest, withInput } from "./responses";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return handleRequest(request, async (tasks) => Response.json(await tasks.getTasks()));
}

export function POST(request: NextRequest) {
  return handleRequest(request, (tasks) =>
    withInput(request, taskSchema, async (input) => {
      const task = await tasks.createTask(input);
      return Response.json(task, { status: 201, headers: { Location: "/api/tasks/" + task.id } });
    }),
  );
}
