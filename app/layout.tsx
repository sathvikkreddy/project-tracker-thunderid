import type { Metadata } from "next";
import { ThunderIDProvider } from "@thunderid/nextjs/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "ThunderID Project Tracker",
  description: "A project management demo focused on ThunderID IAM for AI workflows."
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThunderIDProvider>{children}</ThunderIDProvider>
      </body>
    </html>
  );
}
