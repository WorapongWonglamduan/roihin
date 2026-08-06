export const PRODUCT_TYPE = {
  SIMPLE: "SIMPLE",
  VARIANT: "VARIANT",
  CONFIGURATOR: "CONFIGURATOR",
} as const;

export type ProductTypeValue = (typeof PRODUCT_TYPE)[keyof typeof PRODUCT_TYPE];
