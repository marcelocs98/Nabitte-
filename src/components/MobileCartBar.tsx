import { ArrowRight, CheckCircle2, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreContext';
import { calculateCartTotals, formatBRL } from '../utils/orderMath';

export function MobileCartBar() {
  const { config } = useStoreConfig();
  const { items, openCart, isCartOpen, isCheckoutOpen } = useCart();

  if (items.length === 0 || isCartOpen || isCheckoutOpen) return null;

  const totals = calculateCartTotals(items, config, false);

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#1A3A2A] text-white border-t border-white/15 px-4 py-2.5 shadow-lg">
      <button
        type="button"
        onClick={openCart}
        className="w-full flex items-center justify-between gap-3 cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15">
            <ShoppingBag className="w-4 h-4" />
          </span>
          <div className="text-left">
            <p className="text-xs text-white/80 tabular-nums">
              {totals.totalItemsCount} {totals.totalItemsCount === 1 ? 'item' : 'itens'} no
              carrinho
            </p>
            <p className="text-sm font-semibold tabular-nums">
              {totals.hasCustomPricingItem && totals.knownSubtotal === 0
                ? 'Sob consulta'
                : totals.hasCustomPricingItem
                  ? `${formatBRL(totals.knownSubtotal)} + sob consulta`
                  : formatBRL(totals.knownSubtotal)}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white text-[#1A3A2A] px-3.5 py-2 rounded-lg whitespace-nowrap">
          <span>Ver carrinho</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </button>
    </div>
  );
}

export function ToastBanner() {
  const { toastMessage, dismissToast, openCart } = useCart();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:max-w-sm z-40 bg-[#1B1E1B] text-white px-4 py-3 rounded-xl shadow-xl border border-white/10 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <CheckCircle2 className="w-4 h-4 text-[#A7C49B] shrink-0" />
        <p className="text-xs sm:text-sm font-medium truncate">{toastMessage}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={openCart}
          className="text-xs font-semibold text-[#C6DEC0] hover:underline cursor-pointer"
        >
          Ver
        </button>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Fechar aviso"
          className="p-1 text-white/70 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
