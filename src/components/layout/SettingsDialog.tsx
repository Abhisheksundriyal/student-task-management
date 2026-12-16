"use client";

import { useTheme } from "next-themes";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setName, showSettings } from "@/store/store";

export default function SettingsDialog() {
  const { name, settingsOpen } = useAppSelector((s) => s.workspace);
  const dispatch = useAppDispatch();
  const { theme, setTheme } = useTheme();
  return (
    <Dialog open={settingsOpen} onOpenChange={(open) => dispatch(showSettings(open))}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>Personalize your study space on this browser.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const nextName = String(data.get("name")).trim();
            if (!nextName) return;
            localStorage.setItem("studyflow-name", nextName);
            dispatch(setName(nextName));
            setTheme(data.has("dark") ? "dark" : "light");
            dispatch(showSettings(false));
            toast.success("Settings saved");
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="profile-name">Display name</Label>
            <Input
              required
              pattern=".*\S.*"
              maxLength={35}
              name="name"
              id="profile-name"
              defaultValue={name}
            />
          </div>
          <label className="flex items-center justify-between text-sm">
            Dark mode
            <input
              className="size-4 accent-primary"
              type="checkbox"
              name="dark"
              defaultChecked={theme === "dark"}
            />
          </label>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </DialogClose>
            <Button>Save changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
