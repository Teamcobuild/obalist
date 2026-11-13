import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { MobileOnly } from "@/components/layout/MobileOnly";
import { Toaster } from "@/components/ui/Toaster";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ObaList",
    template: "%s · ObaList",
  },
  description:
    "Obalist helps you plan, track, and stay on budget across every market run.",
  applicationName: "ObaList",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4f5f4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans tracking-tight antialiased">
        <MobileOnly>{children}</MobileOnly>
        <Toaster />
      </body>
    </html>
  );
}
