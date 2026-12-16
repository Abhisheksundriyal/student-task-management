import { getTask, updateTask, deleteTask } from "@/models/Task";
import { taskSchema, taskPatchSchema } from "@/features/tasks/schemas/taskSchema";
import { handleRequest, withInput, notFound } from "../responses";

type Context = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: Context) {
  const { id } = await params;
  return handleRequest(async () => {
    const task = await getTask(id);
    return task ? Response.json(task) : notFound();
  });
}

async function save(request: Request, { params }: Context, partial: boolean) {
  const { id } = await params;
  return handleRequest(() =>
    withInput(request, partial ? taskPatchSchema : taskSchema, async (changes) => {
      const task = await updateTask(id, changes);
      return task ? Response.json(task) : notFound();
    }),
  );
}

export function PUT(request: Request, context: Context) {
  return save(request, context, false);
}
export function PATCH(request: Request, context: Context) {
  return save(request, context, true);
}

export async function DELETE(_: Request, { params }: Context) {
  const { id } = await params;
  return handleRequest(async () =>
    (await deleteTask(id)) ? new Response(null, { status: 204 }) : notFound(),
  );
}
