import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import type { StorageDriver, UploadResult } from "./types";

function getClient(): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
    },
  });
}

export class R2StorageDriver implements StorageDriver {
  async upload(buffer: Buffer, options: { filename: string; contentType: string }): Promise<UploadResult> {
    const client = getClient();

    await client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET,
        Key: options.filename,
        Body: buffer,
        ContentType: options.contentType,
      }),
    );

    return { url: `${process.env.R2_PUBLIC_URL}/${options.filename}`, key: options.filename };
  }

  async delete(key: string): Promise<void> {
    const client = getClient();
    await client.send(new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key }));
  }
}
