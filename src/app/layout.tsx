import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Be_Vietnam_Pro } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], variable: "--font-be-vietnam-pro", display: "swap", weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = { title: "PARALLEL WORLD", description: "Create a world. Change its rules. See what happens." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={beVietnamPro.variable}><Shell>{children}</Shell></body>
    </html>
  );
}
