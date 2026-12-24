import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Duudlga — AI English Speaking Partner",
  description:
    "AI багштай дуугаар ярилцаж, дуудлагаа шалгуулж, түвшиндээ тохирсон хичээл үзэж, үгсийн сангаа баяжуулаарай.",
};

const themeScript = `(function(){try{var t=localStorage.getItem("duudlga.theme");if(t==="light"){document.documentElement.dataset.theme="light"}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="mn" className={manrope.variable} suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
