import { createTask, getTasks } from "@/models/Task";
import { taskSchema } from "@/features/tasks/schemas/taskSchema";
import { handleRequest, withInput } from "./responses";

export const dynamic = "force-dynamic";

export function GET() {
  return handleRequest(async () => Response.json(await getTasks()));
}

export function POST(request: Request) {
  return handleRequest(() =>
    withInput(request, taskSchema, async (input) => {
      const task = await createTask(input);
      return Response.json(task, { status: 201, headers: { Location: "/api/tasks/" + task.id } });
    }),
  );
}
