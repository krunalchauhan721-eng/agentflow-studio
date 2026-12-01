import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentFlow Studio — AI Agent & Workflow Automation",
  description:
    "Visual AI agent & workflow automation dashboard with live multi-step execution, webhook triggers, and run telemetry.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-[#FF8A3D]/30 selection:text-[#F3EEE6]">
        {children}
      </body>
    </html>
  );
}
