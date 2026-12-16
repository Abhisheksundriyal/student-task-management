"use client";

import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Task } from "../types/task.types";
import { errorMessage, useDeleteTaskMutation } from "../api/taskApi";

type Props = {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirect?: boolean;
};
export default function DeleteTaskDialog({ task, open, onOpenChange, redirect }: Props) {
  const [remove, { isLoading }] = useDeleteTaskMutation();
  const router = useRouter();
  async function confirm() {
    try {
      await remove(task.id).unwrap();
      onOpenChange(false);
      if (redirect) router.replace("/tasks");
      toast.success("Task deleted");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete task?</DialogTitle>
          <DialogDescription className="break-words">
            “{task.title}” will be permanently deleted. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isLoading}>
              Cancel
            </Button>
          </DialogClose>
          <Button variant="destructive" disabled={isLoading} onClick={confirm}>
            {isLoading ? "Deleting…" : "Delete task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
