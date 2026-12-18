import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Personal Music",
  description: "A simple personal music app",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#09090d] text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
