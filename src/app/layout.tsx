import type { Metadata } from "next";
import { DM_Sans  } from "next/font/google";
import "./globals.css";

const dmSans  = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});


export const metadata: Metadata = {
  title: "ObaList",
  description: "Obalist helps you plan, track, and stay on budget across every market run.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dmSans.className}  h-full`}
    >
      <body className="min-h-full tracking-tighter antialiased flex flex-col">{children}</body>
    </html>
  );
}
