export type SaladSizeId = 'mini' | 'max' | 'custom';

export type IngredientCategory =
  | 'base'
  | 'proteinas'
  | 'carboidrato'
  | 'vegetais'
  | 'complemento'
  | 'molho';

export type ExtraCategory =
  | 'proteinas'
  | 'vegetais'
  | 'carboidrato'
  | 'complemento'
  | 'molho';

export interface SaladSizeOption {
  id: SaladSizeId;
  name: string;
  weightLabel: string;
  price: number | null; // null for "Sob consulta" (NABITTÊ DO SEU JEITO)
  description: string;
  image: string;
  isCustomPricing: boolean;
  available: boolean;
}

export interface IngredientItem {
  id: string;
  name: string;
  category: IngredientCategory;
  note?: string;
  available: boolean;
}

export interface ExtraPricingRule {
  category: ExtraCategory;
  label: string;
  singularLabel: string;
  price: number;
}

export interface BeverageVariant {
  id: string;
  name: string;
  available: boolean;
}

export interface BeverageProduct {
  id: 'suco-polpa' | 'agua';
  name: string;
  volume: string;
  price: number;
  description: string;
  image: string;
  variantLabel: string;
  variants: BeverageVariant[];
  available: boolean;
}

export type PaymentMethodId = 'pix' | 'dinheiro' | 'credito' | 'debito';

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  label: string;
  enabled: boolean;
}

export interface StoreConfig {
  brandName: string;
  tagline: string;
  whatsappDisplay: string;
  whatsappNormalized: string;
  businessHours: string;
  cityRegion: string;
  instagramHandle: string;
  instagramUrl: string;
  deliveryFee: number | null; // null when unconfigured (never invent fee)
  deliveryFeeLabel: string;
  saladSizes: SaladSizeOption[];
  categoryLimits: Record<IngredientCategory, { min: number; max: number; label: string }>;
  ingredients: Record<IngredientCategory, IngredientItem[]>;
  extraPricing: Record<ExtraCategory, ExtraPricingRule>;
  beverages: BeverageProduct[];
  paymentMethods: PaymentMethodConfig[];
}

export interface SaladExtraSelection {
  ingredientId: string;
  ingredientName: string;
  category: ExtraCategory;
  quantity: number;
}

export interface CustomQuantitySelection {
  ingredientId: string;
  ingredientName: string;
  category: IngredientCategory;
  quantity: number;
}

export interface SaladConfiguration {
  sizeId: SaladSizeId;
  // Standard MINI / MAX selections
  base: string[];
  proteinas: string[];
  carboidrato: string[];
  vegetais: string[];
  complemento: string[];
  molho: string[];
  extras: SaladExtraSelection[];
  // Freeform quantities for "Do Seu Jeito"
  customQuantities: CustomQuantitySelection[];
}

export interface SaladCartItem {
  id: string;
  type: 'salad';
  configuration: SaladConfiguration;
  quantity: number;
}

export interface BeverageCartItem {
  id: string;
  type: 'beverage';
  productId: BeverageProduct['id'];
  productName: string;
  variantId: string;
  variantName: string;
  volume: string;
  unitPrice: number;
  quantity: number;
}

export type CartItem = SaladCartItem | BeverageCartItem;

export type ReceivingMode = 'entrega' | 'retirada';

export interface DeliveryAddress {
  cep: string;
  street: string;
  number: string;
  neighborhood: string;
  complement: string;
  reference: string;
}

export interface CheckoutFormData {
  customerName: string;
  customerPhone: string;
  receivingMode: ReceivingMode;
  address: DeliveryAddress;
  paymentMethod: PaymentMethodId;
  needsChange: boolean;
  changeFor: string;
  notes: string;
}
