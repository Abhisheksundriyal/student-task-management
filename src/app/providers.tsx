"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { setupListeners } from "@reduxjs/toolkit/query";
import { ThemeProvider } from "next-themes";
import { Toaster, toast } from "sonner";
import { makeStore, setName, setToday } from "@/store/store";
import { dateKey } from "@/features/tasks/dates";

export default function Providers({
  children,
  today,
  username,
  canImport,
}: {
  children: ReactNode;
  today: string;
  username: string | null;
  canImport: boolean;
}) {
  const [store] = useState(() => makeStore(today, username ?? "", canImport));
  useEffect(() => {
    const name = localStorage.getItem("studyflow-name." + username);
    if (name) store.dispatch(setName(name));
    const issue = sessionStorage.getItem("import-error");
    if (issue) {
      sessionStorage.removeItem("import-error");
      toast.error(issue + " Retry the import from Settings.");
    }
    const channel = "BroadcastChannel" in window ? new BroadcastChannel("studyflow-session") : null;
    if (channel) channel.onmessage = () => window.location.replace("/");
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", restore);
    const updateDay = () => store.dispatch(setToday(dateKey()));
    updateDay();
    const tick = setInterval(updateDay, 60000);
    const unsubscribe = setupListeners(store.dispatch);
    return () => {
      channel?.close();
      window.removeEventListener("pageshow", restore);
      clearInterval(tick);
      unsubscribe();
    };
  }, [store, username]);
  return (
    <Provider store={store}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={false}
        disableTransitionOnChange
      >
        {children}
        <Toaster position="bottom-center" richColors closeButton />
      </ThemeProvider>
    </Provider>
  );
}
