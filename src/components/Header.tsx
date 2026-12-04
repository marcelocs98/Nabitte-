import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

export function Header() {
  const { totalCount, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Início', href: '#inicio' },
    { label: 'Monte sua salada', href: '#monte-sua-salada' },
    { label: 'Bebidas', href: '#bebidas' },
    { label: 'Sobre a NABITTÊ', href: '#sobre' },
  ];

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F7F3]/95 backdrop-blur-sm border-b border-[#E5E2D9]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#inicio"
          className="font-serif text-2xl sm:text-[1.75rem] font-semibold tracking-[0.12em] text-[#1A3A2A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1A3A2A]"
        >
          NABITTÊ
        </a>

        {/* Zone 2: 4 single-line Navigation Links */}
        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#464B44]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#1A3A2A] transition-colors duration-150 border-b border-transparent hover:border-[#1A3A2A]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary Cart Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Abrir carrinho com ${totalCount} ${totalCount === 1 ? 'item' : 'itens'}`}
            className="inline-flex items-center gap-2.5 bg-[#1A3A2A] text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-[#12291E] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3A2A]"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Carrinho</span>
            <span className="tabular-nums font-semibold bg-white/15 px-2 py-0.5 rounded text-xs">
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E5E2D9] bg-white text-[#1B1E1B] hover:bg-[#F1F5F0] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Compact Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Menu mobile"
          className="md:hidden border-t border-[#E5E2D9] bg-white px-4 py-3 flex flex-col divide-y divide-[#F0EDE5]"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={handleLinkClick}
              className="py-3.5 text-base font-medium text-[#1B1E1B] hover:text-[#1A3A2A] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
