export const AUTH_PROVIDER = {
  GOOGLE: "google",
  FACEBOOK: "facebook",
  LINE: "line",
} as const;

export type AuthProvider = (typeof AUTH_PROVIDER)[keyof typeof AUTH_PROVIDER];

// Only LINE is enabled for now — Google/Facebook app credentials aren't set up yet (deferred).
// This one list controls both which OAuth providers NextAuth registers (src/lib/auth.ts) and
// which buttons the customer login page shows — add GOOGLE/FACEBOOK back here once real
// credentials exist, no other change needed.
export const ENABLED_OAUTH_PROVIDERS: AuthProvider[] = [AUTH_PROVIDER.LINE];

// NextAuth provider id for the customer email/password Credentials provider — distinct from the
// staff Credentials provider's implicit "credentials" id, so authorize()/signIn() can tell them apart.
export const CUSTOMER_CREDENTIALS_PROVIDER_ID = "customer-credentials";
