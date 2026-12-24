import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "Duudlga — Англи дуудлагын дасгал",
  description:
    "Англи хэлний түвшнээ сонгоод, үгсийг микрофоноор уншиж дуудлагаа шалгаарай. Оноо, алдаа, зөвлөмж харна.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="mn">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
