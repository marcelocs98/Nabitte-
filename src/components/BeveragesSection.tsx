import { useState } from 'react';
import { AlertCircle, Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreContext';
import type { BeverageProduct } from '../types/nabitte';
import { formatBRL } from '../utils/orderMath';
import { ResilientImage } from './ResilientImage';

interface BeverageCardProps {
  product: BeverageProduct;
}

function BeverageCard({ product }: BeverageCardProps) {
  const { addBeverage } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const availableVariants = product.variants.filter((v) => v.available);
  const selectedVariant = availableVariants.find((v) => v.id === selectedVariantId);

  const handleAdd = () => {
    if (!selectedVariant) {
      setErrorMsg(
        product.id === 'suco-polpa'
          ? 'Escolha um sabor antes de adicionar ao carrinho.'
          : 'Escolha uma opção antes de adicionar ao carrinho.'
      );
      return;
    }
    setErrorMsg(null);
    addBeverage(product, selectedVariant, quantity);
    setQuantity(1);
  };

  return (
    <article className="flex flex-col rounded-2xl border border-[#E5E2D9] bg-[#F8F7F3] overflow-hidden">
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE3]">
        <ResilientImage
          src={product.image}
          alt={`${product.name} ${product.volume} NABITTÊ`}
          fallbackTitle={product.name}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="p-6 flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-3 mb-1.5">
            <span className="text-xs font-medium text-[#5C6F4E]">
              {product.volume}
            </span>
            <span className="text-xl font-semibold text-[#1A3A2A] tabular-nums">
              {formatBRL(product.price)}
            </span>
          </div>

          <h3 className="font-serif text-2xl font-semibold text-[#1B1E1B] mb-2">
            {product.name}
          </h3>
          <p className="text-sm leading-relaxed text-[#4E534C] mb-5">{product.description}</p>

          {/* Variant Selector */}
          <div className="mb-5">
            <p className="text-xs font-semibold text-[#1B1E1B] mb-2">
              {product.variantLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {availableVariants.map((variant) => {
                const isSelected = selectedVariantId === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setErrorMsg(null);
                    }}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer border min-h-[42px] ${
                      isSelected
                        ? 'bg-[#1A3A2A] text-white border-[#1A3A2A]'
                        : 'bg-white text-[#1B1E1B] border-[#D4CFC3] hover:border-[#1A3A2A]'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                    <span>{variant.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          {errorMsg && (
            <div
              role="alert"
              className="mb-3 p-2.5 rounded-lg bg-[#FDF2F2] border border-[#E5B8B8] flex items-center gap-2 text-xs text-[#7A1E1E]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center gap-3 pt-4 border-t border-[#E5E2D9]">
            <div className="flex items-center border border-[#D4CFC3] rounded-lg bg-white shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label={`Diminuir quantidade de ${product.name}`}
                className="w-10 h-11 flex items-center justify-center text-[#1B1E1B] disabled:opacity-35 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label={`Aumentar quantidade de ${product.name}`}
                className="w-10 h-11 flex items-center justify-center text-[#1B1E1B] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 bg-[#1A3A2A] text-white px-5 py-3 rounded-lg text-sm font-semibold hover:bg-[#12291E] transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>ADICIONAR AO CARRINHO</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function BeveragesSection() {
  const { config } = useStoreConfig();
  const availableBeverages = config.beverages.filter((b) => b.available);

  return (
    <section id="bebidas" className="py-12 md:py-16 border-t border-[#E5E2D9] bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium tracking-[0.06em] text-[#5C6F4E] mb-2">
            Cardápio de bebidas · Acompanhamentos naturais
          </p>
          <h2 className="font-serif text-[clamp(1.85rem,3vw,2.75rem)] leading-[1.12] font-semibold text-[#1B1E1B] mb-3">
            Sucos naturais da polpa e água mineral
          </h2>
          <p className="text-base text-[#4E534C]">
            Escolha seu sabor favorito para acompanhar sua salada e receba tudo gelado e pronto
            para o consumo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {availableBeverages.map((beverage) => (
            <BeverageCard key={beverage.id} product={beverage} />
          ))}
        </div>
      </div>
    </section>
  );
}
