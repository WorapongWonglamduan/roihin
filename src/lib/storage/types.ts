export interface UploadResult {
  url: string;
  key: string;
}

export interface StorageDriver {
  upload(buffer: Buffer, options: { filename: string; contentType: string }): Promise<UploadResult>;
  delete(key: string): Promise<void>;
}
