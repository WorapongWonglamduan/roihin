import type { DefaultSession } from "next-auth";

export type AuthPrincipal = "staff" | "customer";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      principal?: AuthPrincipal;
      // Only ever populated for principal === "staff".
      permissions?: string[];
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    permissions?: string[];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    principal?: AuthPrincipal;
    permissions?: string[];
  }
}
