"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { authRequest, refreshSession } from "@/features/auth/client";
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
  const { name, username, canImport, settingsOpen } = useAppSelector((s) => s.workspace);
  const dispatch = useAppDispatch();
  const { theme, setTheme } = useTheme();
  const [busy, setBusy] = useState(false);
  async function accountAction(action: "import" | "logout") {
    setBusy(true);
    const message = await authRequest(action);
    if (message) {
      toast.error(message);
      setBusy(false);
    } else {
      refreshSession(action === "import" ? "/tasks" : "/");
    }
  }
  return (
    <Dialog open={settingsOpen} onOpenChange={(open) => dispatch(showSettings(open))}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Signed in as <strong>{username}</strong>
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const nextName = String(data.get("name")).trim();
            if (!nextName) return;
            localStorage.setItem("studyflow-name." + username, nextName);
            dispatch(setName(nextName));
            setTheme(data.has("dark") ? "dark" : "light");
            dispatch(showSettings(false));
            toast.success("Settings saved");
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="profile-name">Display name on this browser</Label>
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <Button
            variant="outline"
            type="button"
            disabled={busy}
            onClick={() => accountAction("logout")}
          >
            <LogOut /> Log out
          </Button>
          {canImport && (
            <Button
              variant="link"
              type="button"
              disabled={busy}
              onClick={() => accountAction("import")}
            >
              Import tasks from this browser
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
