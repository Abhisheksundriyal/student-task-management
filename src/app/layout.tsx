import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import "./auth.css";
import { cookies } from "next/headers";
import { currentUser, sessionCookie } from "@/lib/auth";
import { legacyCookie } from "@/models/hostedTasks";
import AuthForm from "@/features/auth/AuthForm";
import Providers from "./providers";
import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";
import { dateKey } from "@/features/tasks/dates";

export const metadata: Metadata = {
  authors: [{ name: "Abhishek Sundriyal" }],
  title: "Studyflow • Student Task Manager",
  description: "Manage assignments, deadlines and study time.",
};
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const username = await currentUser(jar.get(sessionCookie)?.value);
  const canImport = process.env.TASK_STORAGE === "netlify" && jar.has(legacyCookie);
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers today={dateKey()} username={username} canImport={canImport}>
          {username ? (
            <>
              <a
                className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3"
                href="#main"
              >
                Skip to content
              </a>
              <div className="workspace">
                <Sidebar />
                <div className="min-w-0 flex-1">
                  <Navbar />
                  <main id="main">{children}</main>
                </div>
              </div>
            </>
          ) : (
            <AuthForm canImport={canImport} />
          )}
        </Providers>
      </body>
    </html>
  );
}
