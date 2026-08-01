import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export type RegisterCustomerResult =
  | { ok: true; customer: { id: string; email: string; name: string | null } }
  | { ok: false; reason: "EMAIL_TAKEN" | "EMAIL_LINKED_SOCIAL" };

export async function registerCustomer(input: {
  email: string;
  password: string;
  name?: string;
}): Promise<RegisterCustomerResult> {
  const existing = await prisma.customer.findUnique({ where: { email: input.email } });

  if (existing) {
    // No email-verification flow exists yet, so a password can never be silently attached to an
    // account that wasn't created by this same registration path — only the owner of the
    // existing password (if any) knows it; an OAuth-only match must be rejected, not merged.
    return { ok: false, reason: existing.passwordHash ? "EMAIL_TAKEN" : "EMAIL_LINKED_SOCIAL" };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const customer = await prisma.customer.create({
    data: { email: input.email, name: input.name, passwordHash },
  });

  return { ok: true, customer: { id: customer.id, email: customer.email!, name: customer.name } };
}
