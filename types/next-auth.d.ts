import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | null;
      xp: number;
    } & DefaultSession["user"];
  }

  interface User {
    level?: "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | null;
    xp?: number;
  }
}
