import { useState } from 'react';
import { Salad } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({ src, alt, className = '', fallbackTitle }: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFECE3] text-[#1A3A2A] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Salad className="w-8 h-8 mb-2 opacity-70" strokeWidth={1.5} />
        <span className="font-serif text-lg font-semibold tracking-wide">
          {fallbackTitle || 'NABITTÊ'}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
      <span className="pointer-events-none absolute bottom-2 right-2.5 text-[10px] sm:text-[11px] italic font-medium text-white bg-black/55 backdrop-blur-[2px] px-2 py-0.5 rounded">
        *imagem meramente ilustrativa
      </span>
    </div>
  );
}
