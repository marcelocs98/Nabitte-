import { ArrowRight } from 'lucide-react';
import { IMAGES } from '../config/storeConfig';
import type { SaladSizeId } from '../types/nabitte';
import { ResilientImage } from './ResilientImage';

interface PresentationSectionProps {
  onSelectSizeShortcut: (sizeId: SaladSizeId) => void;
}

export function PresentationSection({ onSelectSizeShortcut }: PresentationSectionProps) {
  const categories = [
    {
      title: 'Monte sua salada',
      subtitle: 'Base, proteínas, vegetais e molho',
      description:
        'Escolha camada por camada entre ingredientes frescos preparados diariamente para uma combinação equilibrada.',
      image: IMAGES.layeredSalad,
      alt: 'Salada NABITTÊ em camadas mostrando variedade de folhas, proteínas, grão-de-bico e vegetais frescos',
      cta: 'Começar montagem',
      onClick: () => {
        const el = document.getElementById('monte-sua-salada');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    },
    {
      title: 'Escolha seu tamanho',
      subtitle: '300g, 500g ou Do Seu Jeito',
      description:
        'Porções na medida da sua rotina: Nabittê Mini, Nabittê Max ou montagem totalmente personalizada.',
      image: IMAGES.maxBowl,
      alt: 'Salada NABITTÊ Max de 500g servida com proteína, vegetais selecionados e molho artesanal',
      cta: 'Escolher tamanho',
      onClick: () => {
        onSelectSizeShortcut('max');
        const el = document.getElementById('monte-sua-salada');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    },
    {
      title: 'Nossas bebidas',
      subtitle: 'Sucos da polpa 200ml e águas 500ml',
      description:
        'Sucos naturais de morango, abacaxi e maracujá preparados com polpa selecionada e água mineral gelada.',
      image: IMAGES.juiceBottles,
      alt: 'Garrafas de sucos naturais da polpa NABITTÊ nos sabores morango, maracujá e abacaxi',
      cta: 'Ver bebidas',
      onClick: () => {
        const el = document.getElementById('bebidas');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    },
  ];

  return (
    <section className="py-12 md:py-16 border-t border-[#E5E2D9] bg-white">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-10 md:mb-12">
          <p className="text-xs font-medium tracking-[0.06em] text-[#5C6F4E] mb-2.5">
            Feito com cuidado · Frescor diário · Sabor na medida certa
          </p>
          <h2
            className="font-serif text-[clamp(1.85rem,3vw,2.75rem)] leading-[1.12] font-semibold text-[#1B1E1B] mb-4"
            style={{ textWrap: 'balance' }}
          >
            Mais sabor, frescor e praticidade para o seu dia.
          </h2>
          <p className="text-base leading-relaxed text-[#4E534C]">
            Na NABITTÊ, você escolhe seus ingredientes e monta uma combinação que combina com você.
            Uma experiência prática, saborosa e feita com cuidado em cada detalhe.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <article
              key={cat.title}
              className="group flex flex-col rounded-2xl border border-[#E5E2D9] bg-[#F8F7F3] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE3]">
                <ResilientImage
                  src={cat.image}
                  alt={cat.alt}
                  fallbackTitle={cat.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 flex flex-col flex-1 justify-between">
                <div>
                  <p className="text-xs font-medium text-[#5C6F4E] mb-1.5">{cat.subtitle}</p>
                  <h3 className="font-serif text-2xl font-semibold text-[#1B1E1B] mb-2">
                    {cat.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4E534C] mb-5">{cat.description}</p>
                </div>

                <button
                  type="button"
                  onClick={cat.onClick}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#1A3A2A] hover:text-[#12291E] transition-colors cursor-pointer self-start py-1"
                >
                  <span>{cat.cta}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
