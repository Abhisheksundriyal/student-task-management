import { TaskDetails } from "@/features/tasks";
export default async function EditTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TaskDetails id={id} edit />;
}
