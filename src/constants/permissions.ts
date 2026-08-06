export const PERMISSION = {
  PRODUCTS_VIEW: "products.view",
  PRODUCTS_EDIT: "products.edit",
  ORDERS_VIEW: "orders.view",
  ORDERS_EDIT: "orders.edit",
  INVENTORY_VIEW: "inventory.view",
  INVENTORY_EDIT: "inventory.edit",
  PROMOTIONS_VIEW: "promotions.view",
  PROMOTIONS_EDIT: "promotions.edit",
  SHIPMENTS_VIEW: "shipments.view",
  SHIPMENTS_EDIT: "shipments.edit",
  STAFF_MANAGE: "staff.manage",
  PAYMENTS_APPROVE: "payments.approve",
} as const;

export type Permission = (typeof PERMISSION)[keyof typeof PERMISSION];
