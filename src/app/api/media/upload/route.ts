import { randomUUID } from "node:crypto";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { getStorageDriver } from "@/lib/storage";
import { UPLOAD_PURPOSE } from "@/constants/upload-purpose";

const IMAGE_EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_MODEL_SIZE_BYTES = 20 * 1024 * 1024;

function resolveUpload(file: File, purpose: string): { extension: string; maxSize: number } | null {
  // The extension is derived from the validated MIME type, never the client-supplied filename —
  // otherwise a request could claim `Content-Type: image/png` with a filename like `x.html` and
  // have that extension land on the stored object key.
  const imageExtension = IMAGE_EXTENSION_BY_MIME_TYPE[file.type];
  if (imageExtension) {
    return { extension: imageExtension, maxSize: MAX_IMAGE_SIZE_BYTES };
  }

  // Payment slips are always images (a photo/screenshot of a bank transfer) — never allow the
  // .glb branch below for that purpose.
  if (purpose === UPLOAD_PURPOSE.PAYMENT_SLIP) return null;

  // Browsers commonly send `application/octet-stream` (or nothing) for .glb, since it isn't a
  // consistently registered MIME type — fall back to the filename extension for this case only.
  if (path.extname(file.name).toLowerCase() === ".glb") {
    return { extension: ".glb", maxSize: MAX_MODEL_SIZE_BYTES };
  }

  return null;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const formData = await req.formData();
  const purpose = formData.get("purpose") === UPLOAD_PURPOSE.PAYMENT_SLIP ? UPLOAD_PURPOSE.PAYMENT_SLIP : UPLOAD_PURPOSE.MEDIA;

  // Payment slips are uploaded by the customer who owns the order (ownership itself is
  // enforced when the resulting URL is saved onto the order, not here — this endpoint only
  // ever hands back a URL). Every other purpose stays staff-only, as before.
  const isAuthorized =
    purpose === UPLOAD_PURPOSE.PAYMENT_SLIP
      ? session?.user?.principal === "customer"
      : hasPermission(session, PERMISSION.PRODUCTS_EDIT);
  if (!isAuthorized) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ message: "No file provided" }, { status: 400 });
  }

  const resolved = resolveUpload(file, purpose);
  if (!resolved) {
    return NextResponse.json({ message: "Unsupported file type" }, { status: 400 });
  }

  if (file.size > resolved.maxSize) {
    return NextResponse.json({ message: "File too large" }, { status: 400 });
  }

  // The uploaded key is always a fresh random UUID + an allow-listed extension — the original
  // filename never reaches the filesystem/object key, so there's nothing to path-traverse with.
  const key = `${randomUUID()}${resolved.extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const driver = getStorageDriver();
  const result = await driver.upload(buffer, { filename: key, contentType: file.type });

  return NextResponse.json(result);
}
