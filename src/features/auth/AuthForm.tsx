"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authRequest, refreshSession } from "./client";

export default function AuthForm({ canImport }: { canImport: boolean }) {
  const [signup, setSignup] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setError(null);
    setBusy(true);
    const message = await authRequest(signup ? "signup" : "login", {
      username: String(form.get("username")),
      password: String(form.get("password")),
    });
    if (message) {
      setError(message);
      setBusy(false);
      return;
    }
    if (form.has("import")) {
      const issue = await authRequest("import");
      if (issue) sessionStorage.setItem("import-error", issue);
    }
    refreshSession(signup ? "/" : window.location.href);
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-art">
          <div className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
            <span className="brand-mark ring-1 ring-white/25 rounded-[11px]" />
            Studyflow
          </div>
          <div className="hidden md:block">
            <p className="text-[clamp(34px,3.2vw,48px)] leading-[1.08] font-semibold tracking-[-0.045em]">
              Your tasks, <br />
              <span className="text-[#bcf4d9]">on every device.</span>
            </p>
            <p className="mt-4 max-w-72 text-base leading-relaxed text-emerald-50">
              Keep track of assignments, deadlines and study time in one place.
            </p>
          </div>
          <div className="auth-books" aria-hidden="true" />
        </div>
        <div className="auth-content">
          <h1 className="text-[30px] leading-tight font-bold tracking-[-0.04em]">
            {signup ? "Create an account" : "Welcome back"}
          </h1>
          <p className="mt-2 mb-7 text-[15px] text-muted-foreground">
            {signup
              ? "Choose a username and password for Studyflow."
              : "Log in to see your tasks and deadlines."}
          </p>
          <form key={String(signup)} onSubmit={submit} method="post" className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <UserRound size={17} className="auth-icon" />
                <Input
                  id="username"
                  name="username"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  minLength={3}
                  maxLength={30}
                  placeholder={signup ? "Choose a username" : "Enter your username"}
                  className="h-12 pl-11"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <LockKeyhole size={17} className="auth-icon" />
                <Input
                  id="password"
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                  minLength={signup ? 10 : undefined}
                  maxLength={128}
                  placeholder={signup ? "At least 10 characters" : "Enter your password"}
                  className="h-12 px-11"
                />
                <button
                  type="button"
                  className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {canImport && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md bg-accent p-3 text-sm">
                <input
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                  type="checkbox"
                  name="import"
                />
                Import my previous tasks from this browser
              </label>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button
              type="submit"
              disabled={busy}
              className="h-12 w-full gap-3 text-[15px] font-semibold"
            >
              {signup ? "Create account" : "Log in"}
              {busy ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {signup ? "Already have an account?" : "New to Studyflow?"}{" "}
            <button
              type="button"
              disabled={busy}
              className="font-semibold text-primary hover:underline"
              onClick={() => {
                setSignup(!signup);
                setVisible(false);
                setError(null);
              }}
            >
              {signup ? "Log in" : "Sign up"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
