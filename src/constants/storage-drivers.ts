export const STORAGE_DRIVER = {
  LOCAL: "local",
  R2: "r2",
} as const;

export type StorageDriverKind = (typeof STORAGE_DRIVER)[keyof typeof STORAGE_DRIVER];
