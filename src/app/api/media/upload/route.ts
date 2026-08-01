import { randomUUID } from "node:crypto";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { getStorageDriver } from "@/lib/storage";

const IMAGE_EXTENSION_BY_MIME_TYPE: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_MODEL_SIZE_BYTES = 20 * 1024 * 1024;

function resolveUpload(file: File): { extension: string; maxSize: number } | null {
  // The extension is derived from the validated MIME type, never the client-supplied filename —
  // otherwise a request could claim `Content-Type: image/png` with a filename like `x.html` and
  // have that extension land on the stored object key.
  const imageExtension = IMAGE_EXTENSION_BY_MIME_TYPE[file.type];
  if (imageExtension) {
    return { extension: imageExtension, maxSize: MAX_IMAGE_SIZE_BYTES };
  }

  // Browsers commonly send `application/octet-stream` (or nothing) for .glb, since it isn't a
  // consistently registered MIME type — fall back to the filename extension for this case only.
  if (path.extname(file.name).toLowerCase() === ".glb") {
    return { extension: ".glb", maxSize: MAX_MODEL_SIZE_BYTES };
  }

  return null;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission(session, PERMISSION.PRODUCTS_EDIT)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ message: "No file provided" }, { status: 400 });
  }

  const resolved = resolveUpload(file);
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
