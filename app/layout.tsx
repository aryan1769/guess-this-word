
import type { Metadata, Viewport } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata: Metadata = {
  title: "GuessThisWord.com | Guess the Word",
  description:
    "A daily word puzzle for everyone. Guess the hidden word in six tries, practise unlimited games, and challenge your friends.",
  applicationName: "GuessThisWord",
  keywords: [
    "Guess This Word",
    "word puzzle",
    "daily word game",
    "word guessing game",
    "vocabulary game",
  ],
  openGraph: {
    title: "GuessThisWord.com",
    description: "A daily word puzzle for everyone.",
    type: "website",
    siteName: "GuessThisWord",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090e19",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <div className="min-h-screen pt-[76px]">{children}</div>
        <SpeedInsights />
      </body>
    </html>
  );
}
