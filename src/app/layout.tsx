import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "./globals.css";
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers today={dateKey()}>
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
        </Providers>
      </body>
    </html>
  );
}
