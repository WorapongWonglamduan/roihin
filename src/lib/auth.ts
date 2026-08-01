import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import FacebookProvider from "next-auth/providers/facebook";
import LineProvider from "next-auth/providers/line";
import type { GoogleProfile } from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  AUTH_PROVIDER,
  CUSTOMER_CREDENTIALS_PROVIDER_ID,
  ENABLED_OAUTH_PROVIDERS,
  type AuthProvider,
} from "@/constants/auth-providers";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const staffUser = await prisma.staffUser.findUnique({
          where: { email: credentials.email },
          include: { roles: { include: { role: true } } },
        });

        if (!staffUser || !staffUser.isActive) return null;

        const passwordMatches = await bcrypt.compare(credentials.password, staffUser.passwordHash);
        if (!passwordMatches) return null;

        const permissions = Array.from(
          new Set(
            staffUser.roles.flatMap((staffUserRole) => staffUserRole.role.permissions as string[]),
          ),
        );

        return {
          id: staffUser.id,
          name: staffUser.name,
          email: staffUser.email,
          permissions,
        };
      },
    }),
    CredentialsProvider({
      id: CUSTOMER_CREDENTIALS_PROVIDER_ID,
      name: "Customer Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const customer = await prisma.customer.findUnique({ where: { email: credentials.email } });
        if (!customer?.passwordHash) return null;

        const passwordMatches = await bcrypt.compare(credentials.password, customer.passwordHash);
        if (!passwordMatches) return null;

        return {
          id: customer.id,
          name: customer.name ?? undefined,
          email: customer.email ?? undefined,
        };
      },
    }),
    // Only providers listed in ENABLED_OAUTH_PROVIDERS get registered — Google/Facebook are
    // deferred until real app credentials exist, so they're left out entirely rather than
    // registered-but-unused.
    ...(ENABLED_OAUTH_PROVIDERS.includes(AUTH_PROVIDER.GOOGLE)
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID ?? "",
            clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
          }),
        ]
      : []),
    ...(ENABLED_OAUTH_PROVIDERS.includes(AUTH_PROVIDER.FACEBOOK)
      ? [
          FacebookProvider({
            clientId: process.env.FACEBOOK_CLIENT_ID ?? "",
            clientSecret: process.env.FACEBOOK_CLIENT_SECRET ?? "",
          }),
        ]
      : []),
    ...(ENABLED_OAUTH_PROVIDERS.includes(AUTH_PROVIDER.LINE)
      ? [
          LineProvider({
            clientId: process.env.LINE_CLIENT_ID ?? "",
            clientSecret: process.env.LINE_CLIENT_SECRET ?? "",
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!account) return false;
      if (account.provider === "credentials") return true;
      if (account.provider === CUSTOMER_CREDENTIALS_PROVIDER_ID) return true;

      const provider = account.provider as AuthProvider;
      const providerAccountId = account.providerAccountId;

      const existingAccount = await prisma.customerAccount.findUnique({
        where: { provider_providerAccountId: { provider, providerAccountId } },
      });

      if (existingAccount) {
        user.id = existingAccount.customerId;
        return true;
      }

      const email = user.email ?? undefined;
      // Only Google reports a verified email we can trust (email_verified) — matching an
      // existing Customer by email is safe there. Facebook/Line don't, and with no email
      // verification flow of our own yet, blind email-matching for them would let anyone who
      // knows a victim's address hijack an existing account. So those always create a fresh
      // Customer, and a genuine email collision is refused rather than silently merged.
      const isVerifiedGoogle =
        provider === AUTH_PROVIDER.GOOGLE && (profile as GoogleProfile | undefined)?.email_verified === true;

      let customer;
      if (isVerifiedGoogle && email) {
        customer = await prisma.customer.upsert({
          where: { email },
          update: {},
          create: { email, name: user.name ?? undefined },
        });
      } else {
        if (email && (await prisma.customer.findUnique({ where: { email } }))) {
          return false;
        }
        customer = await prisma.customer.create({ data: { email, name: user.name ?? undefined } });
      }

      await prisma.customerAccount.create({
        data: { customerId: customer.id, provider, providerAccountId },
      });

      user.id = customer.id;
      return true;
    },
    async jwt({ token, user, account }) {
      if (user && account) {
        token.id = user.id;
        if (account.provider === "credentials") {
          token.principal = "staff";
          token.permissions = (user as unknown as { permissions: string[] }).permissions;
        } else {
          token.principal = "customer";
          token.permissions = undefined;
        }
      }
      return token;
    },
    async session({ session, token }) {
      session.user = {
        ...session.user,
        id: token.id as string,
        principal: token.principal,
        permissions: token.permissions,
      };
      return session;
    },
  },
  pages: {
    // Customer-facing — the only flow that hits NextAuth's redirect-based error
    // page (OAuth). The staff login form calls signIn() with redirect: false and
    // handles errors inline, so it never lands here.
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
};
