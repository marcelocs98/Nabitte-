import type {
  BeverageCartItem,
  CartItem,
  CheckoutFormData,
  IngredientCategory,
  SaladCartItem,
  StoreConfig,
} from '../types/nabitte';
import {
  calculateCartTotals,
  calculateSaladUnitPrice,
  formatBRL,
  getIngredientName,
} from './orderMath';

const CATEGORY_TITLES: Record<IngredientCategory, string> = {
  base: 'Base',
  proteinas: 'Proteínas',
  carboidrato: 'Carboidrato',
  vegetais: 'Vegetais',
  complemento: 'Complemento',
  molho: 'Molho',
};

function formatSaladBlock(item: SaladCartItem, config: StoreConfig): string {
  const { configuration, quantity } = item;
  const size = config.saladSizes.find((s) => s.id === configuration.sizeId);
  const sizeTitle = size
    ? size.weightLabel && !size.isCustomPricing
      ? `${size.name} — ${size.weightLabel}`
      : size.name
    : 'SALADA NABITTÊ';

  const lines: string[] = [`*${sizeTitle}*`, `Quantidade: ${quantity}`];

  if (configuration.sizeId === 'custom') {
    const categories: IngredientCategory[] = [
      'base',
      'proteinas',
      'carboidrato',
      'vegetais',
      'complemento',
      'molho',
    ];
    for (const cat of categories) {
      const catItems = configuration.customQuantities.filter(
        (entry) => entry.category === cat && entry.quantity > 0
      );
      if (catItems.length > 0) {
        lines.push('');
        lines.push(`${CATEGORY_TITLES[cat]}:`);
        for (const entry of catItems) {
          lines.push(`- ${entry.quantity}x ${entry.ingredientName}`);
        }
      }
    }
    lines.push('');
    lines.push('Valor da salada: Sob consulta (confirmar valor com a equipe NABITTÊ).');
    return lines.join('\n');
  }

  const orderedCategories: IngredientCategory[] = [
    'base',
    'proteinas',
    'carboidrato',
    'vegetais',
    'complemento',
    'molho',
  ];

  for (const cat of orderedCategories) {
    const selectedIds = configuration[cat];
    if (selectedIds.length > 0) {
      lines.push('');
      lines.push(`${CATEGORY_TITLES[cat]}:`);
      for (const id of selectedIds) {
        lines.push(`- ${getIngredientName(config, cat, id)}`);
      }
    }
  }

  if (configuration.extras.length > 0) {
    lines.push('');
    lines.push('Adicionais:');
    for (const extra of configuration.extras) {
      const rule = config.extraPricing[extra.category];
      const extraUnitPrice = rule ? rule.price : 0;
      const lineExtraTotal = extraUnitPrice * extra.quantity;
      const prefix = extra.quantity > 1 ? `${extra.quantity}x ` : '';
      lines.push(
        `- ${rule.singularLabel} (${prefix}${extra.ingredientName}): ${formatBRL(lineExtraTotal)}`
      );
    }
  }

  const pricing = calculateSaladUnitPrice(configuration, config);
  lines.push('');
  if (pricing.unitTotal !== null) {
    const lineTotal = pricing.unitTotal * quantity;
    lines.push(
      quantity > 1
        ? `Valor da salada (${quantity}x ${formatBRL(pricing.unitTotal)}): ${formatBRL(lineTotal)}`
        : `Valor da salada: ${formatBRL(lineTotal)}`
    );
  }

  return lines.join('\n');
}

function formatBeveragesBlock(beverages: BeverageCartItem[]): string {
  return beverages
    .map((item) => {
      const lineTotal = item.unitPrice * item.quantity;
      const label =
        item.productId === 'suco-polpa'
          ? `Suco de ${item.variantName} ${item.volume}`
          : `${item.variantName} ${item.volume}`;
      return `- ${item.quantity}x ${label} — ${formatBRL(lineTotal)}`;
    })
    .join('\n');
}

export function buildWhatsAppOrderMessage(
  items: CartItem[],
  checkout: CheckoutFormData,
  config: StoreConfig
): string {
  const salads = items.filter((item): item is SaladCartItem => item.type === 'salad');
  const beverages = items.filter((item): item is BeverageCartItem => item.type === 'beverage');
  const isDelivery = checkout.receivingMode === 'entrega';
  const totals = calculateCartTotals(items, config, isDelivery);

  const sections: string[] = [];

  sections.push('🥗 *NOVO PEDIDO — NABITTÊ*');
  sections.push('━━━━━━━━━━━━━━━━━━');

  // Dados do cliente
  sections.push(
    [
      '👤 *DADOS DO CLIENTE*',
      `Nome: ${checkout.customerName.trim()}`,
      `Telefone: ${checkout.customerPhone.trim()}`,
    ].join('\n')
  );

  // Recebimento
  const receivingLines: string[] = [
    '📍 *RECEBIMENTO*',
    `Modalidade: ${isDelivery ? 'Entrega' : 'Retirada no estabelecimento'}`,
  ];
  if (isDelivery) {
    const addr = checkout.address;
    const addressParts = [
      `${addr.street.trim()}, ${addr.number.trim()}`,
      addr.neighborhood.trim(),
      `CEP: ${addr.cep.trim()}`,
    ];
    if (addr.complement.trim()) {
      addressParts.push(`Complemento: ${addr.complement.trim()}`);
    }
    if (addr.reference.trim()) {
      addressParts.push(`Referência: ${addr.reference.trim()}`);
    }
    receivingLines.push(`Endereço: ${addressParts.join(' — ')}`);
  }
  sections.push(receivingLines.join('\n'));

  // Saladas
  if (salads.length > 0) {
    sections.push('━━━━━━━━━━━━━━━━━━');
    sections.push('🥗 *PEDIDO*');
    for (const salad of salads) {
      sections.push(formatSaladBlock(salad, config));
    }
  }

  // Bebidas
  if (beverages.length > 0) {
    sections.push('━━━━━━━━━━━━━━━━━━');
    sections.push(['🥤 *BEBIDAS*', formatBeveragesBlock(beverages)].join('\n'));
  }

  // Resumo financeiro e pagamento
  sections.push('━━━━━━━━━━━━━━━━━━');
  const paymentLabel =
    config.paymentMethods.find((m) => m.id === checkout.paymentMethod)?.label ||
    checkout.paymentMethod;

  const summaryLines: string[] = ['💰 *RESUMO DO PEDIDO*'];

  if (totals.hasCustomPricingItem && totals.knownSubtotal === 0) {
    summaryLines.push('Subtotal: Sob consulta (Nabittê Do Seu Jeito)');
  } else if (totals.hasCustomPricingItem) {
    summaryLines.push(
      `Subtotal: ${formatBRL(totals.knownSubtotal)} + salada Do Seu Jeito (sob consulta)`
    );
  } else {
    summaryLines.push(`Subtotal: ${formatBRL(totals.knownSubtotal)}`);
  }

  if (isDelivery) {
    summaryLines.push(
      totals.deliveryFee !== null
        ? `Entrega: ${formatBRL(totals.deliveryFee)}`
        : 'Entrega: Taxa a confirmar'
    );
  } else {
    summaryLines.push('Entrega: Retirada no local (sem taxa)');
  }

  if (totals.hasCustomPricingItem) {
    summaryLines.push(
      totals.knownTotal > 0
        ? `*TOTAL: ${formatBRL(totals.knownTotal)} + item sob consulta*`
        : '*TOTAL: Sob consulta (confirmar valor pelo WhatsApp)*'
    );
  } else if (isDelivery && totals.deliveryFee === null) {
    summaryLines.push(`*TOTAL: ${formatBRL(totals.knownTotal)} (+ taxa de entrega a confirmar)*`);
  } else {
    summaryLines.push(`*TOTAL: ${formatBRL(totals.knownTotal)}*`);
  }

  summaryLines.push('');
  summaryLines.push(`Pagamento: ${paymentLabel}`);

  if (checkout.paymentMethod === 'dinheiro') {
    summaryLines.push(
      checkout.needsChange && checkout.changeFor.trim()
        ? `Troco: Para ${checkout.changeFor.trim()}`
        : 'Troco: Não precisa'
    );
  }

  if (checkout.notes.trim()) {
    summaryLines.push(`Observações: ${checkout.notes.trim()}`);
  }

  sections.push(summaryLines.join('\n'));
  sections.push('━━━━━━━━━━━━━━━━━━');
  sections.push('Pedido realizado pelo cardápio digital NABITTÊ.');

  return sections.join('\n\n');
}

export function buildWhatsAppUrl(
  items: CartItem[],
  checkout: CheckoutFormData,
  config: StoreConfig
): string {
  const message = buildWhatsAppOrderMessage(items, checkout, config);
  return `https://wa.me/${config.whatsappNormalized}?text=${encodeURIComponent(message)}`;
}
