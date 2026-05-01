import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "bo-mini-integrations",
  description: "Standalone integration pipeline simulator",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
