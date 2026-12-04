import type {
  CartItem,
  ExtraCategory,
  IngredientCategory,
  SaladConfiguration,
  StoreConfig,
} from '../types/nabitte';

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getIngredientName(
  config: StoreConfig,
  category: IngredientCategory,
  id: string
): string {
  const found = config.ingredients[category].find((item) => item.id === id);
  return found ? found.name : id;
}

export function calculateSaladUnitPrice(
  configuration: SaladConfiguration,
  config: StoreConfig
): {
  basePrice: number | null;
  extrasTotal: number;
  unitTotal: number | null;
  isCustomPricing: boolean;
} {
  const size = config.saladSizes.find((s) => s.id === configuration.sizeId);
  if (!size || size.isCustomPricing || size.price === null) {
    return {
      basePrice: null,
      extrasTotal: 0,
      unitTotal: null,
      isCustomPricing: true,
    };
  }

  let extrasCents = 0;
  for (const extra of configuration.extras) {
    const rule = config.extraPricing[extra.category];
    if (rule && extra.quantity > 0) {
      extrasCents += Math.round(rule.price * 100) * extra.quantity;
    }
  }

  const baseCents = Math.round(size.price * 100);
  return {
    basePrice: baseCents / 100,
    extrasTotal: extrasCents / 100,
    unitTotal: (baseCents + extrasCents) / 100,
    isCustomPricing: false,
  };
}

export interface CartTotals {
  knownSubtotal: number;
  hasCustomPricingItem: boolean;
  deliveryFee: number | null;
  knownTotal: number;
  totalItemsCount: number;
}

export function calculateCartTotals(
  items: CartItem[],
  config: StoreConfig,
  isDelivery: boolean
): CartTotals {
  let subtotalCents = 0;
  let hasCustomPricingItem = false;
  let totalItemsCount = 0;

  for (const item of items) {
    totalItemsCount += item.quantity;
    if (item.type === 'beverage') {
      subtotalCents += Math.round(item.unitPrice * 100) * item.quantity;
    } else {
      const priceInfo = calculateSaladUnitPrice(item.configuration, config);
      if (priceInfo.unitTotal === null) {
        hasCustomPricingItem = true;
      } else {
        subtotalCents += Math.round(priceInfo.unitTotal * 100) * item.quantity;
      }
    }
  }

  const deliveryFee = isDelivery ? config.deliveryFee : 0;
  const deliveryCents = deliveryFee !== null ? Math.round(deliveryFee * 100) : 0;

  return {
    knownSubtotal: subtotalCents / 100,
    hasCustomPricingItem,
    deliveryFee,
    knownTotal: (subtotalCents + deliveryCents) / 100,
    totalItemsCount,
  };
}

export function createEmptySaladConfiguration(sizeId: SaladConfiguration['sizeId'] = 'mini'): SaladConfiguration {
  return {
    sizeId,
    base: [],
    proteinas: [],
    carboidrato: [],
    vegetais: [],
    complemento: [],
    molho: [],
    extras: [],
    customQuantities: [],
  };
}

export function getExtraCategoryOrder(): ExtraCategory[] {
  return ['proteinas', 'vegetais', 'carboidrato', 'complemento', 'molho'];
}

export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatCepMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}
