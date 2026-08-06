// What an upload to POST /api/media/upload is for — determines who's allowed to call it.
// "media" (staff, products.edit) is the default/existing behavior; "payment-slip" additionally
// allows a customer principal, since customers upload their own payment slip at checkout.
export const UPLOAD_PURPOSE = {
  MEDIA: "media",
  PAYMENT_SLIP: "payment-slip",
} as const;

export type UploadPurpose = (typeof UPLOAD_PURPOSE)[keyof typeof UPLOAD_PURPOSE];
