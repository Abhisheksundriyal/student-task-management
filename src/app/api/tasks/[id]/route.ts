import type { NextRequest } from "next/server";
import { taskSchema, taskPatchSchema } from "@/features/tasks/schemas/taskSchema";
import { handleRequest, withInput, notFound } from "../responses";

type Context = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return handleRequest(request, async (tasks) => {
    const task = await tasks.getTask(id);
    return task ? Response.json(task) : notFound();
  });
}

async function save(request: NextRequest, { params }: Context, partial: boolean) {
  const { id } = await params;
  return handleRequest(request, (tasks) =>
    withInput(request, partial ? taskPatchSchema : taskSchema, async (changes) => {
      const task = await tasks.updateTask(id, changes);
      return task ? Response.json(task) : notFound();
    }),
  );
}

export function PUT(request: NextRequest, context: Context) {
  return save(request, context, false);
}
export function PATCH(request: NextRequest, context: Context) {
  return save(request, context, true);
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return handleRequest(request, async (tasks) =>
    (await tasks.deleteTask(id)) ? new Response(null, { status: 204 }) : notFound(),
  );
}
