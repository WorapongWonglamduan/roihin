import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { StorageDriver, UploadResult } from "./types";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

export class LocalStorageDriver implements StorageDriver {
  async upload(buffer: Buffer, options: { filename: string; contentType: string }): Promise<UploadResult> {
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, options.filename), buffer);
    return { url: `/uploads/${options.filename}`, key: options.filename };
  }

  async delete(key: string): Promise<void> {
    await unlink(path.join(UPLOAD_DIR, key)).catch(() => undefined);
  }
}
