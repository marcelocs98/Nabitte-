import { MessageCircle } from 'lucide-react';
import { useStoreConfig } from '../context/StoreContext';

export function Footer() {
  const { config } = useStoreConfig();

  const whatsappDirectUrl = `https://wa.me/${config.whatsappNormalized}?text=${encodeURIComponent(
    'Olá, NABITTÊ! Gostaria de tirar uma dúvida sobre o cardápio.'
  )}`;

  return (
    <footer className="border-t border-[#E5E2D9] bg-[#1A3A2A] text-white py-12 md:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <p className="font-serif text-3xl font-semibold tracking-[0.12em] text-white mb-2">
              {config.brandName}
            </p>
            <p className="text-sm text-white/80 mb-5">{config.tagline}</p>

            <a
              href={whatsappDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 bg-white text-[#1A3A2A] px-5 py-3 rounded-lg text-sm font-semibold hover:bg-[#F1F5F0] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Falar no WhatsApp · {config.whatsappDisplay}</span>
            </a>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <p className="text-xs font-semibold tracking-wider text-white/60 uppercase mb-3">
              Cardápio
            </p>
            <ul className="space-y-2.5 text-sm text-white/85">
              <li>
                <a href="#inicio" className="hover:text-white transition-colors">
                  Início
                </a>
              </li>
              <li>
                <a href="#monte-sua-salada" className="hover:text-white transition-colors">
                  Monte sua salada
                </a>
              </li>
              <li>
                <a href="#bebidas" className="hover:text-white transition-colors">
                  Bebidas
                </a>
              </li>
              <li>
                <a href="#sobre" className="hover:text-white transition-colors">
                  Sobre a NABITTÊ
                </a>
              </li>
            </ul>
          </div>

          {/* Commercial & Social Info (Configurable) */}
          <div className="md:col-span-4 space-y-3 text-sm text-white/85">
            <p className="text-xs font-semibold tracking-wider text-white/60 uppercase">
              Atendimento
            </p>
            <p>{config.businessHours}</p>
            <p>{config.cityRegion}</p>
            <p>WhatsApp: {config.whatsappDisplay}</p>
            <p>
              Instagram:{' '}
              <a
                href={config.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-white"
              >
                {config.instagramHandle}
              </a>
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/65">
          <p>© {new Date().getFullYear()} {config.brandName}. Todos os direitos reservados.</p>
          <p>Cardápio digital · Pedido direto pelo WhatsApp</p>
        </div>
      </div>
    </footer>
  );
}
