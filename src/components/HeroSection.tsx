import { ArrowRight } from 'lucide-react';
import { IMAGES } from '../config/storeConfig';
import { ResilientImage } from './ResilientImage';

export function HeroSection() {
  return (
    <section id="inicio" className="pt-8 pb-12 md:pt-12 md:pb-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col justify-center py-2 md:py-6">
            <p className="text-xs sm:text-sm font-medium tracking-[0.06em] text-[#5C6F4E] mb-4">
              Cozinha artesanal · Ingredientes frescos · Montagem personalizada
            </p>

            <h1
              className="font-serif text-[clamp(2.5rem,4.5vw,4rem)] leading-[1.06] font-semibold text-[#1B1E1B] tracking-[-0.015em] mb-5"
              style={{ textWrap: 'balance' }}
            >
              Sua rotina mais leve começa aqui.
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#4E534C] max-w-[52ch] mb-8">
              Saladas fresquinhas, ingredientes selecionados e combinações do seu jeito. Monte sua
              refeição e aproveite cada detalhe.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <a
                href="#monte-sua-salada"
                className="inline-flex items-center justify-center gap-2.5 bg-[#1A3A2A] text-white px-7 py-3.5 rounded-lg text-sm font-semibold tracking-wide hover:bg-[#12291E] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3A2A]"
              >
                <span>MONTE SUA SALADA</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#bebidas"
                className="inline-flex items-center justify-center px-7 py-3.5 rounded-lg text-sm font-semibold tracking-wide border border-[#C9C4B8] bg-white text-[#1B1E1B] hover:border-[#1A3A2A] hover:text-[#1A3A2A] transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                VER CARDÁPIO
              </a>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E5E2D9] grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-[#5A5F58]">Nabittê Mini</p>
                <p className="text-base sm:text-lg font-semibold text-[#1B1E1B] tabular-nums mt-0.5">
                  300g · R$ 34,90
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A5F58]">Nabittê Max</p>
                <p className="text-base sm:text-lg font-semibold text-[#1B1E1B] tabular-nums mt-0.5">
                  500g · R$ 45,90
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A5F58]">Sucos da polpa</p>
                <p className="text-base sm:text-lg font-semibold text-[#1B1E1B] tabular-nums mt-0.5">
                  200ml · R$ 10,00
                </p>
              </div>
            </div>
          </div>

          {/* Right Product Photography Column */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full rounded-2xl overflow-hidden border border-[#E5E2D9] bg-white aspect-[4/3] lg:aspect-auto lg:min-h-[470px]">
              <ResilientImage
                src={IMAGES.heroSalad}
                alt="Salada personalizada NABITTÊ em embalagem transparente com etiqueta circular escura da marca e camadas de ingredientes frescos"
                className="w-full h-full object-cover"
                fallbackTitle="NABITTÊ — Salada Fresca"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
