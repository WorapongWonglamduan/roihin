import { NextRequest, NextResponse } from "next/server";
import { registerSchema, type RegisterFormValues } from "@/components/pages/customer-register/config";
import { registerCustomer } from "@/lib/customers/register-customer";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const result = registerSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ message: "INVALID_INPUT" }, { status: 400 });
  }

  const { email, password, name } = result.data as unknown as RegisterFormValues;
  const outcome = await registerCustomer({ email, password, name });

  if (!outcome.ok) {
    return NextResponse.json({ message: outcome.reason }, { status: 409 });
  }

  return NextResponse.json(outcome.customer, { status: 201 });
}
