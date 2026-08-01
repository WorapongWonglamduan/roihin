import { STORAGE_DRIVER } from "@/constants/storage-drivers";
import { LocalStorageDriver } from "./local-driver";
import { R2StorageDriver } from "./r2-driver";
import type { StorageDriver } from "./types";

let cached: StorageDriver | null = null;

export function getStorageDriver(): StorageDriver {
  if (cached) return cached;

  cached = process.env.STORAGE_DRIVER === STORAGE_DRIVER.R2 ? new R2StorageDriver() : new LocalStorageDriver();
  return cached;
}

export type { StorageDriver, UploadResult } from "./types";
