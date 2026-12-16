"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { setupListeners } from "@reduxjs/toolkit/query";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { makeStore, setName, setToday } from "@/store/store";
import { dateKey } from "@/features/tasks/dates";

export default function Providers({ children, today }: { children: ReactNode; today: string }) {
  const [store] = useState(() => makeStore(today));
  useEffect(() => {
    const name = localStorage.getItem("studyflow-name");
    if (name) store.dispatch(setName(name));
    const updateDay = () => store.dispatch(setToday(dateKey()));
    updateDay();
    const tick = setInterval(updateDay, 60000);
    const unsubscribe = setupListeners(store.dispatch);
    return () => {
      clearInterval(tick);
      unsubscribe();
    };
  }, [store]);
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
