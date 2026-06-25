import type { Metadata } from "next";
import { Inter, Newsreader } from "next/font/google";
import { QueryProvider } from "@/src/providers/query-provider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader" });

export const metadata: Metadata = {
  title: "Memory Lane",
  description: "AI-powered family memory companion",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${newsreader.variable}`}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
