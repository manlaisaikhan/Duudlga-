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
  title: "Duudlga — Англи дуудлагын дасгал",
  description:
    "Англи хэлний түвшнээ сонгоод, үгсийг микрофоноор уншиж дуудлагаа шалгаарай. Оноо, алдаа, зөвлөмж харна.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="mn" className={manrope.variable}>
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
