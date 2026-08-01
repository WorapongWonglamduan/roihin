export interface PricedOption {
  priceDelta: number;
}

export function calculatePrice(basePrice: number, selectedOptions: PricedOption[]): number {
  return selectedOptions.reduce((total, option) => total + option.priceDelta, basePrice);
}
