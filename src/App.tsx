import { useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { BeveragesSection } from './components/BeveragesSection';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MobileCartBar, ToastBanner } from './components/MobileCartBar';
import { PresentationSection } from './components/PresentationSection';
import { SaladConfigurator } from './components/SaladConfigurator';
import { CartProvider, useCart } from './context/CartContext';
import { StoreProvider } from './context/StoreContext';
import type { SaladSizeId } from './types/nabitte';

function NabitteStorefront() {
  const { items } = useCart();
  const [shortcutSize, setShortcutSize] = useState<SaladSizeId | null>(null);

  return (
    <div className={`min-h-screen flex flex-col bg-[#F8F7F3] text-[#1B1E1B] ${items.length > 0 ? 'pb-16 md:pb-0' : ''}`}>
      <Header />

      <main className="flex-1">
        <HeroSection />
        <PresentationSection onSelectSizeShortcut={(sizeId) => setShortcutSize(sizeId)} />
        <SaladConfigurator
          externalSizeSelection={shortcutSize}
          onClearExternalSize={() => setShortcutSize(null)}
        />
        <BeveragesSection />
        <AboutSection />
      </main>

      <Footer />
      <CartDrawer />
      <CheckoutModal />
      <MobileCartBar />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <CartProvider>
        <NabitteStorefront />
      </CartProvider>
    </StoreProvider>
  );
}
