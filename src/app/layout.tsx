import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { RoleProvider } from "@/context/RoleContext";

export const metadata: Metadata = {
  title: "SpecKit — Enterprise SDD Platform",
  description: "Spec-Driven Development handoff orchestration for enterprise teams",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex h-screen overflow-hidden">
        <RoleProvider>
          <Sidebar />
          <main className="flex-1 overflow-y-auto bg-slate-50">
            {children}
          </main>
        </RoleProvider>
      </body>
    </html>
  );
}
