import { useEffect } from 'react';
import {
  ArrowRight,
  Edit3,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreContext';
import type { IngredientCategory, SaladCartItem } from '../types/nabitte';
import {
  calculateCartTotals,
  calculateSaladUnitPrice,
  formatBRL,
  getIngredientName,
} from '../utils/orderMath';

function SaladCartItemCard({ item }: { item: SaladCartItem }) {
  const { config } = useStoreConfig();
  const { updateItemQuantity, removeItem, startEditingSalad } = useCart();

  const { configuration, quantity } = item;
  const size = config.saladSizes.find((s) => s.id === configuration.sizeId);
  const pricing = calculateSaladUnitPrice(configuration, config);
  const isCustom = configuration.sizeId === 'custom';

  const categories: IngredientCategory[] = [
    'base',
    'proteinas',
    'carboidrato',
    'vegetais',
    'complemento',
    'molho',
  ];

  return (
    <div className="rounded-xl border border-[#E5E2D9] bg-[#F8F7F3] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#5C6F4E]">
            {size?.weightLabel || 'Personalizada'}
          </p>
          <h4 className="font-serif text-xl font-semibold text-[#1B1E1B]">
            {size?.name || 'Salada NABITTÊ'}
          </h4>
        </div>

        <div className="text-right">
          {pricing.unitTotal !== null ? (
            <>
              <p className="text-sm font-semibold text-[#1A3A2A] tabular-nums">
                {formatBRL(pricing.unitTotal * quantity)}
              </p>
              {quantity > 1 && (
                <p className="text-xs text-[#5A5F58] tabular-nums">
                  {formatBRL(pricing.unitTotal)} cada
                </p>
              )}
            </>
          ) : (
            <p className="text-xs font-semibold text-[#1A3A2A]">Sob consulta</p>
          )}
        </div>
      </div>

      {/* Selected Ingredients List */}
      <div className="text-xs text-[#4E534C] space-y-1 border-t border-[#E5E2D9] pt-2.5">
        {categories.map((cat) => {
          const names = isCustom
            ? configuration.customQuantities
                .filter((q) => q.category === cat && q.quantity > 0)
                .map((q) => `${q.quantity}x ${q.ingredientName}`)
            : configuration[cat].map((id) => getIngredientName(config, cat, id));

          if (names.length === 0) return null;
          return (
            <p key={cat}>
              <span className="font-semibold text-[#1B1E1B]">
                {config.categoryLimits[cat].label}:
              </span>{' '}
              {names.join(', ')}
            </p>
          );
        })}

        {!isCustom && configuration.extras.length > 0 && (
          <div className="pt-1.5 mt-1.5 border-t border-[#E5E2D9]">
            <p className="font-semibold text-[#1A3A2A] mb-0.5">Adicionais:</p>
            {configuration.extras.map((extra) => {
              const rule = config.extraPricing[extra.category];
              return (
                <p
                  key={`${extra.category}-${extra.ingredientId}`}
                  className="flex justify-between gap-2 tabular-nums"
                >
                  <span>
                    {extra.quantity}x {extra.ingredientName}
                  </span>
                  <span>+ {formatBRL(rule.price * extra.quantity)}</span>
                </p>
              );
            })}
          </div>
        )}

        {isCustom && (
          <p className="pt-1 font-medium text-[#1A3A2A]">
            Valor personalizado. Confirmar com a equipe pelo WhatsApp.
          </p>
        )}
      </div>

      {/* Actions Row */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E2D9]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateItemQuantity(item.id, -1)}
            aria-label="Diminuir quantidade da salada"
            className="w-8 h-8 rounded-lg border border-[#D4CFC3] bg-white flex items-center justify-center hover:border-[#1A3A2A] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-6 text-center text-sm font-semibold tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => updateItemQuantity(item.id, 1)}
            aria-label="Aumentar quantidade da salada"
            className="w-8 h-8 rounded-lg border border-[#D4CFC3] bg-white flex items-center justify-center hover:border-[#1A3A2A] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => startEditingSalad(item)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A3A2A] hover:underline cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar</span>
          </button>
          <button
            type="button"
            onClick={() => removeItem(item.id)}
            aria-label="Remover salada do carrinho"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#7A1E1E] hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remover</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { config } = useStoreConfig();
  const {
    items,
    isCartOpen,
    closeCart,
    openCheckout,
    updateItemQuantity,
    removeItem,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  const totals = calculateCartTotals(items, config, false);

  const handleAddMore = () => {
    closeCart();
    const el = document.getElementById('monte-sua-salada');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de compras NABITTÊ"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#E5E2D9] shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#E5E2D9] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1A3A2A]" />
            <h2 className="font-serif text-2xl font-semibold text-[#1B1E1B]">
              Seu Carrinho
            </h2>
            <span className="text-xs font-medium text-[#5A5F58] tabular-nums">
              · {totals.totalItemsCount} {totals.totalItemsCount === 1 ? 'item' : 'itens'}
            </span>
          </div>

          <button
            type="button"
            onClick={closeCart}
            aria-label="Fechar carrinho"
            className="w-10 h-10 rounded-lg border border-[#E5E2D9] flex items-center justify-center text-[#1B1E1B] hover:bg-[#F8F7F3] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="w-10 h-10 text-[#9CA895] mx-auto mb-3" strokeWidth={1.5} />
              <p className="font-serif text-2xl font-semibold text-[#1B1E1B] mb-1.5">
                Seu carrinho está vazio
              </p>
              <p className="text-sm text-[#5A5F58] max-w-xs mx-auto mb-6">
                Monte uma salada do seu jeito ou escolha um suco natural da polpa para começar seu
                pedido.
              </p>
              <button
                type="button"
                onClick={handleAddMore}
                className="inline-flex items-center gap-2 bg-[#1A3A2A] text-white px-5 py-3 rounded-lg text-sm font-semibold hover:bg-[#12291E] cursor-pointer"
              >
                <span>MONTE SUA SALADA</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {items.map((item) => {
                if (item.type === 'salad') {
                  return <SaladCartItemCard key={item.id} item={item} />;
                }

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#E5E2D9] bg-[#F8F7F3] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#5C6F4E]">{item.volume}</p>
                        <h4 className="font-serif text-xl font-semibold text-[#1B1E1B]">
                          {item.productName}
                        </h4>
                        <p className="text-xs text-[#4E534C] mt-0.5">
                          Opção: <strong className="text-[#1B1E1B]">{item.variantName}</strong>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[#1A3A2A] tabular-nums">
                          {formatBRL(item.unitPrice * item.quantity)}
                        </p>
                        {item.quantity > 1 && (
                          <p className="text-xs text-[#5A5F58] tabular-nums">
                            {formatBRL(item.unitPrice)} cada
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E2D9]">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateItemQuantity(item.id, -1)}
                          aria-label={`Diminuir quantidade de ${item.variantName}`}
                          className="w-8 h-8 rounded-lg border border-[#D4CFC3] bg-white flex items-center justify-center hover:border-[#1A3A2A] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateItemQuantity(item.id, 1)}
                          aria-label={`Aumentar quantidade de ${item.variantName}`}
                          className="w-8 h-8 rounded-lg border border-[#D4CFC3] bg-white flex items-center justify-center hover:border-[#1A3A2A] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#7A1E1E] hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleAddMore}
                  className="text-xs font-semibold text-[#1A3A2A] hover:underline cursor-pointer"
                >
                  + Adicionar mais produtos
                </button>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-medium text-[#7A1E1E] hover:underline cursor-pointer"
                >
                  Limpar carrinho
                </button>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer Totals */}
        {items.length > 0 && (
          <div className="p-5 border-t border-[#E5E2D9] bg-[#F8F7F3] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#4E534C]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#1B1E1B] tabular-nums">
                  {totals.hasCustomPricingItem && totals.knownSubtotal === 0
                    ? 'Sob consulta'
                    : totals.hasCustomPricingItem
                      ? `${formatBRL(totals.knownSubtotal)} + sob consulta`
                      : formatBRL(totals.knownSubtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-[#5A5F58]">
                <span>Entrega</span>
                <span>
                  {config.deliveryFee !== null
                    ? `${formatBRL(config.deliveryFee)} (se entrega)`
                    : 'Definida na finalização'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={openCheckout}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#1A3A2A] text-white px-6 py-3.5 rounded-lg text-sm font-semibold hover:bg-[#12291E] transition-colors cursor-pointer min-h-[46px]"
            >
              <span>FINALIZAR PEDIDO</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
