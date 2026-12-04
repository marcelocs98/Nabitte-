import { ArrowRight } from 'lucide-react';
import { IMAGES } from '../config/storeConfig';
import { ResilientImage } from './ResilientImage';

export function AboutSection() {
  return (
    <section id="sobre" className="py-12 md:py-16 border-t border-[#E5E2D9] bg-[#F8F7F3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-[#E5E2D9] bg-white aspect-[4/3]">
              <ResilientImage
                src={IMAGES.miniBowl}
                alt="Salada fresca NABITTÊ preparada com ingredientes selecionados"
                fallbackTitle="Sobre a NABITTÊ"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.06em] text-[#5C6F4E] mb-2.5">
              Sobre a NABITTÊ · Cuidado em cada camada
            </p>
            <h2
              className="font-serif text-[clamp(1.85rem,3vw,2.65rem)] leading-[1.12] font-semibold text-[#1B1E1B] mb-4"
              style={{ textWrap: 'balance' }}
            >
              Seu sabor. Suas escolhas. Seu momento.
            </h2>
            <p className="text-base leading-relaxed text-[#4E534C] mb-6">
              A NABITTÊ nasceu para tornar a alimentação equilibrada prática e prazerosa. Cada
              salada é montada na hora com folhas higienizadas, proteínas preparadas com tempero
              leve, vegetais frescos e molhos selecionados em embalagens transparentes que valorizam
              a qualidade de cada ingrediente.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-[#E5E2D9] mb-7">
              <div>
                <p className="text-sm font-semibold text-[#1B1E1B]">Preparo artesanal</p>
                <p className="text-xs text-[#5A5F58] mt-1">
                  Ingredientes selecionados e montados sob demanda para manter a crocância.
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1B1E1B]">Personalização real</p>
                <p className="text-xs text-[#5A5F58] mt-1">
                  Você define a base, proteínas, carboidrato, vegetais, complemento e molho.
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1B1E1B]">Pedido direto</p>
                <p className="text-xs text-[#5A5F58] mt-1">
                  Sem cadastros longos: finalize sua escolha direto pelo WhatsApp.
                </p>
              </div>
            </div>

            <a
              href="#monte-sua-salada"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1A3A2A] hover:text-[#12291E] transition-colors"
            >
              <span>Montar minha salada agora</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
