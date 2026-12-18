import type { Metadata, Viewport } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";
import PlayerRoot from "@/components/player/PlayerRoot";
import PwaRegister from "@/components/PwaRegister";
import Monitoring from "@/components/Monitoring";

export const metadata: Metadata = {
  title: {
    default: "My Music",
    template: "%s · My Music",
  },
  description: "Play, search, and organize your music.",
  applicationName: "My Music",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "My Music",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090d",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#09090d] text-zinc-100 antialiased">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <AppShell>{children}</AppShell>
        <PlayerRoot />
        <PwaRegister />
        <Monitoring />
      </body>
    </html>
  );
}
