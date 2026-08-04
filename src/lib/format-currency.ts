const currencyFormatter = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

export function formatCurrency(value: number | string): string {
  return currencyFormatter.format(Number(value));
}
