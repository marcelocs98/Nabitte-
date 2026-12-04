import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreContext';
import type {
  ExtraCategory,
  IngredientCategory,
  IngredientItem,
  SaladConfiguration,
  SaladSizeId,
} from '../types/nabitte';
import {
  calculateSaladUnitPrice,
  createEmptySaladConfiguration,
  formatBRL,
  getExtraCategoryOrder,
  getIngredientName,
} from '../utils/orderMath';
import { ResilientImage } from './ResilientImage';

interface SaladConfiguratorProps {
  externalSizeSelection: SaladSizeId | null;
  onClearExternalSize: () => void;
}

const STEPS = [
  { index: 0, code: '01', label: 'Tamanho', key: 'tamanho' },
  { index: 1, code: '02', label: 'Base', key: 'base' },
  { index: 2, code: '03', label: 'Proteínas', key: 'proteinas' },
  { index: 3, code: '04', label: 'Carboidrato', key: 'carboidrato' },
  { index: 4, code: '05', label: 'Vegetais', key: 'vegetais' },
  { index: 5, code: '06', label: 'Complemento', key: 'complemento' },
  { index: 6, code: '07', label: 'Molho', key: 'molho' },
  { index: 7, code: '08', label: 'Adicionais', key: 'adicionais' },
  { index: 8, code: '09', label: 'Revisão', key: 'revisao' },
] as const;

const INGREDIENT_STEP_MAP: Record<number, IngredientCategory> = {
  1: 'base',
  2: 'proteinas',
  3: 'carboidrato',
  4: 'vegetais',
  5: 'complemento',
  6: 'molho',
};

const CATEGORY_HEADINGS: Record<IngredientCategory, { title: string; subtitle: string }> = {
  base: {
    title: 'Escolha a Base',
    subtitle: 'Selecione exatamente 1 opção de folha fresca para a base da sua salada.',
  },
  proteinas: {
    title: 'Escolha as Proteínas',
    subtitle:
      'Escolha até 2 opções incluídas (opcional). Frango em cubos e Iscas de carne não podem ser combinados juntos; você pode combinar qualquer um deles com outra proteína.',
  },
  carboidrato: {
    title: 'Escolha o Carboidrato',
    subtitle: 'Selecione 1 opção incluída para dar energia e equilíbrio à refeição.',
  },
  vegetais: {
    title: 'Escolha os Vegetais',
    subtitle: 'Escolha até 5 opções frescas incluídas no tamanho escolhido (opcional).',
  },
  complemento: {
    title: 'Escolha o Complemento',
    subtitle: 'Selecione 1 toque especial incluído para finalizar as texturas.',
  },
  molho: {
    title: 'Escolha o Molho',
    subtitle: 'Selecione 1 molho incluído preparado para realçar o sabor dos ingredientes.',
  },
};

export function SaladConfigurator({
  externalSizeSelection,
  onClearExternalSize,
}: SaladConfiguratorProps) {
  const { config } = useStoreConfig();
  const { addSalad, updateSalad, editingSaladItem, clearEditingSalad, openCart } = useCart();

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [salad, setSalad] = useState<SaladConfiguration>(() =>
    createEmptySaladConfiguration('mini')
  );
  const [saladQuantity, setSaladQuantity] = useState<number>(1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [limitNotice, setLimitNotice] = useState<string | null>(null);
  const [activeExtraCategory, setActiveExtraCategory] = useState<ExtraCategory>('proteinas');

  // Sync when editing an existing salad from the cart
  useEffect(() => {
    if (editingSaladItem) {
      setSalad(JSON.parse(JSON.stringify(editingSaladItem.configuration)));
      setSaladQuantity(editingSaladItem.quantity);
      setCurrentStep(8); // Go straight to review so user can inspect and jump to any step
      setValidationError(null);
      setLimitNotice(null);
    }
  }, [editingSaladItem]);

  // Sync when triggered by shortcut card ("Escolha seu tamanho")
  useEffect(() => {
    if (externalSizeSelection) {
      setSalad((prev) => ({ ...prev, sizeId: externalSizeSelection }));
      setCurrentStep(0);
      setValidationError(null);
      onClearExternalSize();
    }
  }, [externalSizeSelection, onClearExternalSize]);

  const isCustomMode = salad.sizeId === 'custom';
  const selectedSize = useMemo(
    () => config.saladSizes.find((s) => s.id === salad.sizeId) || config.saladSizes[0],
    [config.saladSizes, salad.sizeId]
  );

  const pricing = useMemo(
    () => calculateSaladUnitPrice(salad, config),
    [salad, config]
  );

  const validateStep = (stepIndex: number): string | null => {
    if (stepIndex === 0) {
      if (!salad.sizeId) return 'Escolha um tamanho para continuar.';
      return null;
    }

    if (stepIndex >= 1 && stepIndex <= 6) {
      const category = INGREDIENT_STEP_MAP[stepIndex];
      if (isCustomMode) {
        // In "Do Seu Jeito", allow flexibility per step, just check overall before review
        return null;
      }
      const limit = config.categoryLimits[category];
      const count = salad[category].length;
      if (count < limit.min) {
        if (limit.min === 1 && limit.max === 1) {
          return `Selecione 1 opção em ${limit.label} para continuar.`;
        }
        return `Selecione pelo menos ${limit.min} opção em ${limit.label} para continuar.`;
      }
      return null;
    }

    if (stepIndex === 7) {
      // Adicionais is always optional
      return null;
    }

    return null;
  };

  const isAllRequiredComplete = useMemo(() => {
    if (isCustomMode) {
      return salad.customQuantities.some((item) => item.quantity > 0);
    }
    const categories: IngredientCategory[] = [
      'base',
      'proteinas',
      'carboidrato',
      'vegetais',
      'complemento',
      'molho',
    ];
    return categories.every((cat) => {
      const limit = config.categoryLimits[cat];
      const count = salad[cat].length;
      return count >= limit.min && count <= limit.max;
    });
  }, [isCustomMode, salad, config.categoryLimits]);

  const firstIncompleteStepIndex = useMemo(() => {
    if (isCustomMode) {
      return salad.customQuantities.some((item) => item.quantity > 0) ? -1 : 1;
    }
    for (let i = 1; i <= 6; i++) {
      const cat = INGREDIENT_STEP_MAP[i];
      const limit = config.categoryLimits[cat];
      if (salad[cat].length < limit.min) {
        return i;
      }
    }
    return -1;
  }, [isCustomMode, salad, config.categoryLimits]);

  const handleSelectSize = (sizeId: SaladSizeId) => {
    setValidationError(null);
    setLimitNotice(null);
    setSalad((prev) => ({
      ...prev,
      sizeId,
    }));
  };

  const handleToggleStandardIngredient = (category: IngredientCategory, ingredientId: string) => {
    setValidationError(null);
    setLimitNotice(null);

    const limit = config.categoryLimits[category];
    const current = salad[category];
    const exists = current.includes(ingredientId);

    if (exists) {
      setSalad((prev) => ({
        ...prev,
        [category]: prev[category].filter((id) => id !== ingredientId),
      }));
      return;
    }

    // For single-choice categories (limit.max === 1), cleanly replace selection
    if (limit.max === 1) {
      setSalad((prev) => ({
        ...prev,
        [category]: [ingredientId],
      }));
      return;
    }

    // Enforce included limit strictly
    if (current.length >= limit.max) {
      setLimitNotice(
        `Limite incluído de ${limit.max} ${limit.max === 1 ? 'opção' : 'opções'} em ${limit.label} atingido. Para acrescentar mais itens, utilize a etapa 08. Adicionais.`
      );
      return;
    }

    // Enforce mutual exclusion between Frango em cubos and Iscas de carne
    if (category === 'proteinas') {
      if (ingredientId === 'frango-cubos' && current.includes('iscas-carne')) {
        setLimitNotice(
          'Não é possível escolher Frango em cubos e Iscas de carne na mesma seleção. Você pode combinar Iscas de carne com outra proteína.'
        );
        return;
      }
      if (ingredientId === 'iscas-carne' && current.includes('frango-cubos')) {
        setLimitNotice(
          'Não é possível escolher Iscas de carne e Frango em cubos na mesma seleção. Você pode combinar Frango em cubos com outra proteína.'
        );
        return;
      }
    }

    setSalad((prev) => ({
      ...prev,
      [category]: [...prev[category], ingredientId],
    }));
  };

  const getCustomQty = (ingredientId: string): number => {
    return salad.customQuantities.find((q) => q.ingredientId === ingredientId)?.quantity || 0;
  };

  const handleUpdateCustomQuantity = (item: IngredientItem, delta: number) => {
    setValidationError(null);
    setLimitNotice(null);
    setSalad((prev) => {
      const existing = prev.customQuantities.find((q) => q.ingredientId === item.id);
      if (!existing && delta > 0) {
        return {
          ...prev,
          customQuantities: [
            ...prev.customQuantities,
            {
              ingredientId: item.id,
              ingredientName: item.name,
              category: item.category,
              quantity: delta,
            },
          ],
        };
      }
      const nextList = prev.customQuantities
        .map((q) => {
          if (q.ingredientId !== item.id) return q;
          const nextQty = q.quantity + delta;
          return nextQty > 0 ? { ...q, quantity: nextQty } : null;
        })
        .filter((q): q is NonNullable<typeof q> => q !== null);

      return { ...prev, customQuantities: nextList };
    });
  };

  const getExtraQty = (category: ExtraCategory, ingredientId: string): number => {
    return (
      salad.extras.find(
        (e) => e.category === category && e.ingredientId === ingredientId
      )?.quantity || 0
    );
  };

  const handleUpdateExtra = (
    category: ExtraCategory,
    item: IngredientItem,
    delta: number
  ) => {
    setSalad((prev) => {
      const existing = prev.extras.find(
        (e) => e.category === category && e.ingredientId === item.id
      );
      if (!existing && delta > 0) {
        return {
          ...prev,
          extras: [
            ...prev.extras,
            {
              ingredientId: item.id,
              ingredientName: item.name,
              category,
              quantity: delta,
            },
          ],
        };
      }
      const nextExtras = prev.extras
        .map((e) => {
          if (e.category === category && e.ingredientId === item.id) {
            const nextQty = e.quantity + delta;
            return nextQty > 0 ? { ...e, quantity: nextQty } : null;
          }
          return e;
        })
        .filter((e): e is NonNullable<typeof e> => e !== null);

      return { ...prev, extras: nextExtras };
    });
  };

  const handleRemoveExtra = (category: ExtraCategory, ingredientId: string) => {
    setSalad((prev) => ({
      ...prev,
      extras: prev.extras.filter(
        (e) => !(e.category === category && e.ingredientId === ingredientId)
      ),
    }));
  };

  const handleNext = () => {
    const error = validateStep(currentStep);
    if (error) {
      setValidationError(error);
      return;
    }

    // Before entering Review (Step 8), verify overall requirements
    if (currentStep === 7 && !isAllRequiredComplete) {
      if (isCustomMode) {
        setValidationError(
          'Selecione pelo menos 1 ingrediente em sua salada Do Seu Jeito antes de revisar.'
        );
      } else if (firstIncompleteStepIndex !== -1) {
        const missingCat = INGREDIENT_STEP_MAP[firstIncompleteStepIndex];
        setValidationError(
          `Complete a etapa ${config.categoryLimits[missingCat].label} antes de revisar.`
        );
        setCurrentStep(firstIncompleteStepIndex);
      }
      return;
    }

    setValidationError(null);
    setLimitNotice(null);
    setCurrentStep((prev) => Math.min(STEPS.length - 1, prev + 1));
  };

  const handleBack = () => {
    setValidationError(null);
    setLimitNotice(null);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleJumpToStep = (targetIndex: number) => {
    setValidationError(null);
    setLimitNotice(null);

    if (targetIndex <= currentStep) {
      setCurrentStep(targetIndex);
      return;
    }

    // Jumping forward: verify all intermediate required steps
    for (let i = 0; i < targetIndex; i++) {
      const err = validateStep(i);
      if (err) {
        setValidationError(err);
        setCurrentStep(i);
        return;
      }
    }

    if (targetIndex === 8 && !isAllRequiredComplete) {
      if (isCustomMode) {
        setValidationError(
          'Selecione pelo menos 1 ingrediente antes de avançar para a revisão.'
        );
        return;
      }
      if (firstIncompleteStepIndex !== -1) {
        const missingCat = INGREDIENT_STEP_MAP[firstIncompleteStepIndex];
        setValidationError(
          `Complete a etapa ${config.categoryLimits[missingCat].label} antes de revisar.`
        );
        setCurrentStep(firstIncompleteStepIndex);
        return;
      }
    }

    setCurrentStep(targetIndex);
  };

  const handleAddOrSaveToCart = () => {
    if (!isAllRequiredComplete) {
      if (isCustomMode) {
        setValidationError('Escolha pelo menos 1 ingrediente para adicionar ao carrinho.');
      } else if (firstIncompleteStepIndex !== -1) {
        setCurrentStep(firstIncompleteStepIndex);
        setValidationError('Complete todas as categorias obrigatórias antes de adicionar.');
      }
      return;
    }

    if (editingSaladItem) {
      updateSalad(editingSaladItem.id, salad);
      setSalad(createEmptySaladConfiguration('mini'));
      setSaladQuantity(1);
      setCurrentStep(0);
      openCart();
      return;
    }

    addSalad(salad, saladQuantity);
    setSalad(createEmptySaladConfiguration('mini'));
    setSaladQuantity(1);
    setCurrentStep(0);
    setValidationError(null);
    setLimitNotice(null);
  };

  const handleResetBuilder = () => {
    if (editingSaladItem) {
      clearEditingSalad();
    }
    setSalad(createEmptySaladConfiguration('mini'));
    setSaladQuantity(1);
    setCurrentStep(0);
    setValidationError(null);
    setLimitNotice(null);
  };

  const activeIngredientCategory = INGREDIENT_STEP_MAP[currentStep];

  return (
    <section
      id="monte-sua-salada"
      className="py-12 md:py-16 border-t border-[#E5E2D9] bg-[#F8F7F3]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.06em] text-[#5C6F4E] mb-2">
              {editingSaladItem
                ? 'Editando salada do seu carrinho'
                : 'Configurador interativo · Montagem passo a passo'}
            </p>
            <h2 className="font-serif text-[clamp(2rem,3.2vw,2.85rem)] leading-[1.1] font-semibold text-[#1B1E1B]">
              Monte sua salada NABITTÊ
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {editingSaladItem && (
              <button
                type="button"
                onClick={handleResetBuilder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#D4CFC3] bg-white text-[#4E534C] hover:text-[#1B1E1B] cursor-pointer"
              >
                Cancelar edição
              </button>
            )}
            <button
              type="button"
              onClick={handleResetBuilder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#5A5F58] hover:text-[#1A3A2A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recomeçar montagem</span>
            </button>
          </div>
        </div>

        {/* 9-Step Progress Stepper */}
        <div
          className="mb-8 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
          aria-label="Etapas de montagem"
        >
          <ol className="flex items-center gap-1.5 min-w-max">
            {STEPS.map((step) => {
              const isActive = currentStep === step.index;
              const cat = INGREDIENT_STEP_MAP[step.index];
              const isCompleted =
                step.index === 0
                  ? Boolean(salad.sizeId)
                  : cat
                    ? isCustomMode
                      ? salad.customQuantities.some((q) => q.category === cat && q.quantity > 0)
                      : config.categoryLimits[cat].min === 0
                        ? salad[cat].length > 0 || currentStep > step.index
                        : salad[cat].length >= config.categoryLimits[cat].min
                    : step.index === 7
                      ? currentStep > 7 || salad.extras.length > 0
                      : false;

              return (
                <li key={step.key}>
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(step.index)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      isActive
                        ? 'bg-[#1A3A2A] text-white border-[#1A3A2A]'
                        : isCompleted
                          ? 'bg-white text-[#1A3A2A] border-[#C9D3C4] hover:border-[#1A3A2A]'
                          : 'bg-white/70 text-[#5A5F58] border-[#E5E2D9] hover:border-[#C9C4B8]'
                    }`}
                  >
                    <span className="tabular-nums opacity-75">{step.code}.</span>
                    <span>{step.label}</span>
                    {isCompleted && !isActive && (
                      <Check className="w-3.5 h-3.5 text-[#1A3A2A]" strokeWidth={2.2} />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Main 2-Column Workspace: Step Area (Left) + Real-Time Summary (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Interactive Step Area */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5E2D9] p-5 sm:p-8">
            {/* Step 01: Size Selection */}
            {currentStep === 0 && (
              <div>
                <div className="mb-6">
                  <p className="text-xs font-medium text-[#5C6F4E] mb-1">
                    01. Tamanho da porção
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B1E1B]">
                    Escolha o tamanho ideal para sua refeição
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {config.saladSizes
                    .filter((s) => s.available)
                    .map((size) => {
                      const isSelected = salad.sizeId === size.id;
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => handleSelectSize(size.id)}
                          aria-pressed={isSelected}
                          className={`text-left flex flex-col rounded-xl border overflow-hidden transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3A2A] ${
                            isSelected
                              ? 'border-[#1A3A2A] ring-1 ring-[#1A3A2A] bg-[#F1F5F0]'
                              : 'border-[#E5E2D9] bg-[#F8F7F3] hover:border-[#9CA895]'
                          }`}
                        >
                          <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE3]">
                            <ResilientImage
                              src={size.image}
                              alt={`${size.name} ${size.weightLabel}`}
                              fallbackTitle={size.name}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="p-4 flex flex-col flex-1 justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2 mb-1.5">
                                <span className="text-xs font-medium text-[#5C6F4E]">
                                  {size.weightLabel}
                                </span>
                                {isSelected && (
                                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#1A3A2A] text-white shrink-0">
                                    <Check className="w-3 h-3" strokeWidth={2.5} />
                                  </span>
                                )}
                              </div>
                              <h4 className="font-serif text-xl font-semibold text-[#1B1E1B] mb-2">
                                {size.name}
                              </h4>
                              <p className="text-xs leading-relaxed text-[#4E534C] mb-4">
                                {size.description}
                              </p>
                            </div>

                            <div className="pt-3 border-t border-[#E5E2D9]">
                              {size.price !== null ? (
                                <p className="text-lg font-semibold text-[#1A3A2A] tabular-nums">
                                  {formatBRL(size.price)}
                                </p>
                              ) : (
                                <p className="text-sm font-semibold text-[#1A3A2A]">
                                  Sob consulta
                                </p>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>

                {isCustomMode && (
                  <div
                    role="status"
                    className="mt-5 p-4 rounded-xl bg-[#F1F5F0] border border-[#C9D3C4] flex items-start gap-3"
                  >
                    <AlertCircle className="w-5 h-5 text-[#1A3A2A] shrink-0 mt-0.5" />
                    <div className="text-sm text-[#1B1E1B]">
                      <p className="font-semibold">
                        Valor personalizado. Consulte nossa equipe pelo WhatsApp.
                      </p>
                      <p className="text-[#4E534C] mt-0.5">
                        Você poderá escolher livremente os ingredientes e as quantidades desejadas
                        nas próximas etapas. O valor final será confirmado pela nossa equipe antes do
                        preparo.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Steps 02 to 07: Ingredient Categories */}
            {currentStep >= 1 && currentStep <= 6 && activeIngredientCategory && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-[#E5E2D9]">
                  <div>
                    <p className="text-xs font-medium text-[#5C6F4E] mb-1">
                      {STEPS[currentStep].code}. {config.categoryLimits[activeIngredientCategory].label}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B1E1B]">
                      {CATEGORY_HEADINGS[activeIngredientCategory].title}
                    </h3>
                    <p className="text-sm text-[#4E534C] mt-1">
                      {isCustomMode
                        ? 'Modo Do Seu Jeito: defina livremente as quantidades desejadas de cada ingrediente.'
                        : CATEGORY_HEADINGS[activeIngredientCategory].subtitle}
                    </p>
                  </div>

                  {!isCustomMode ? (
                    <div className="shrink-0 bg-[#F1F5F0] border border-[#C9D3C4] px-3.5 py-2 rounded-lg text-xs font-semibold text-[#1A3A2A] tabular-nums self-start sm:self-center">
                      {salad[activeIngredientCategory].length} de{' '}
                      {config.categoryLimits[activeIngredientCategory].max}{' '}
                      {salad[activeIngredientCategory].length === 1
                        ? 'selecionado'
                        : 'selecionados'}
                    </div>
                  ) : (
                    <div className="shrink-0 bg-[#F1F5F0] border border-[#C9D3C4] px-3.5 py-2 rounded-lg text-xs font-semibold text-[#1A3A2A] self-start sm:self-center">
                      Quantidades livres · Sob consulta
                    </div>
                  )}
                </div>

                {/* Ingredient Selection Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {config.ingredients[activeIngredientCategory]
                    .filter((item) => item.available)
                    .map((item) => {
                      if (isCustomMode) {
                        const qty = getCustomQty(item.id);
                        const isSelected = qty > 0;
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between gap-3 p-4 rounded-xl border transition-colors ${
                              isSelected
                                ? 'border-[#1A3A2A] bg-[#F1F5F0]'
                                : 'border-[#E5E2D9] bg-[#F8F7F3]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1B1E1B] truncate">
                                {item.name}
                              </p>
                              {item.note && (
                                <p className="text-xs text-[#5A5F58] mt-0.5">{item.note}</p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleUpdateCustomQuantity(item, -1)}
                                disabled={qty === 0}
                                aria-label={`Diminuir quantidade de ${item.name}`}
                                className="w-9 h-9 rounded-lg border border-[#D4CFC3] bg-white flex items-center justify-center text-[#1B1E1B] disabled:opacity-35 hover:border-[#1A3A2A] cursor-pointer disabled:cursor-not-allowed"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-sm font-semibold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateCustomQuantity(item, 1)}
                                aria-label={`Aumentar quantidade de ${item.name}`}
                                className="w-9 h-9 rounded-lg border border-[#1A3A2A] bg-[#1A3A2A] text-white flex items-center justify-center hover:bg-[#12291E] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      }

                      const isSelected = salad[activeIngredientCategory].includes(item.id);
                      const limit = config.categoryLimits[activeIngredientCategory];
                      const atLimit =
                        limit.max > 1 &&
                        salad[activeIngredientCategory].length >= limit.max &&
                        !isSelected;
                      const isProteinConflict =
                        activeIngredientCategory === 'proteinas' &&
                        !isSelected &&
                        ((item.id === 'frango-cubos' &&
                          salad.proteinas.includes('iscas-carne')) ||
                          (item.id === 'iscas-carne' &&
                            salad.proteinas.includes('frango-cubos')));

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            handleToggleStandardIngredient(activeIngredientCategory, item.id)
                          }
                          aria-pressed={isSelected}
                          className={`flex items-center justify-between gap-3 p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer min-h-[64px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3A2A] ${
                            isSelected
                              ? 'border-[#1A3A2A] ring-1 ring-[#1A3A2A] bg-[#F1F5F0]'
                              : isProteinConflict || atLimit
                                ? 'border-[#E5E2D9] bg-[#F8F7F3]/70 opacity-65 hover:border-[#C9C4B8]'
                                : 'border-[#E5E2D9] bg-[#F8F7F3] hover:border-[#9CA895] hover:bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1B1E1B]">{item.name}</p>
                            {isProteinConflict ? (
                              <p className="text-xs text-[#7A1E1E] mt-0.5">
                                {item.id === 'frango-cubos'
                                  ? 'Não combina com Iscas de carne'
                                  : 'Não combina com Frango em cubos'}
                              </p>
                            ) : item.note ? (
                              <p className="text-xs text-[#5A5F58] mt-0.5">{item.note}</p>
                            ) : (
                              <p className="text-xs text-[#5C6F4E] mt-0.5">
                                {isSelected ? 'Selecionado' : 'Incluído no tamanho'}
                              </p>
                            )}
                          </div>

                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-[#1A3A2A] text-white'
                                : 'border border-[#C9C4B8] bg-white text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </span>
                        </button>
                      );
                    })}
                </div>

                {limitNotice && (
                  <div
                    role="status"
                    className="mt-4 p-3.5 rounded-xl bg-[#FDF8EE] border border-[#E6D4AD] flex items-start gap-2.5 text-xs sm:text-sm text-[#5C4417]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{limitNotice}</span>
                  </div>
                )}
              </div>
            )}

            {/* Step 08: Adicionais */}
            {currentStep === 7 && (
              <div>
                <div className="mb-6 pb-4 border-b border-[#E5E2D9]">
                  <p className="text-xs font-medium text-[#5C6F4E] mb-1">
                    08. Extras opcionais
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B1E1B]">
                    Quer deixar sua salada ainda mais completa?
                  </h3>
                  {!isCustomMode ? (
                    <p className="text-sm text-[#4E534C] mt-1">
                      Adicione ingredientes extras abaixo. Suas escolhas incluídas já estão
                      garantidas e não serão cobradas novamente.
                    </p>
                  ) : (
                    <p className="text-sm text-[#4E534C] mt-1">
                      Você escolheu o tamanho Nabittê Do Seu Jeito. Todas as quantidades escolhidas
                      nas etapas anteriores seguem para orçamento direto pelo WhatsApp.
                    </p>
                  )}
                </div>

                {isCustomMode ? (
                  <div className="p-5 rounded-xl bg-[#F1F5F0] border border-[#C9D3C4] text-sm text-[#1B1E1B]">
                    <p className="font-semibold mb-1">
                      Valor personalizado. Consulte nossa equipe pelo WhatsApp.
                    </p>
                    <p className="text-[#4E534C]">
                      Caso queira acrescentar ou ajustar a quantidade de algum item, utilize o botão{' '}
                      <strong>VOLTAR</strong> para editar qualquer categoria antes de revisar.
                    </p>
                  </div>
                ) : (
                  <div>
                    {/* Category Tabs for Extras */}
                    <div className="flex flex-wrap gap-2 mb-5">
                      {getExtraCategoryOrder().map((cat) => {
                        const rule = config.extraPricing[cat];
                        const isTabActive = activeExtraCategory === cat;
                        const countInCat = salad.extras
                          .filter((e) => e.category === cat)
                          .reduce((acc, e) => acc + e.quantity, 0);

                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setActiveExtraCategory(cat)}
                            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                              isTabActive
                                ? 'bg-[#1A3A2A] text-white border-[#1A3A2A]'
                                : 'bg-[#F8F7F3] text-[#1B1E1B] border-[#E5E2D9] hover:border-[#9CA895]'
                            }`}
                          >
                            <span>{rule.label}</span>
                            <span className="tabular-nums opacity-85">
                              +{formatBRL(rule.price)}
                            </span>
                            {countInCat > 0 && (
                              <span
                                className={`tabular-nums px-1.5 py-0.5 rounded text-[11px] ${
                                  isTabActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-[#1A3A2A] text-white'
                                }`}
                              >
                                {countInCat}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Ingredients in Active Extra Category */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {config.ingredients[activeExtraCategory]
                        .filter((i) => i.available)
                        .map((item) => {
                          const qty = getExtraQty(activeExtraCategory, item.id);
                          const rule = config.extraPricing[activeExtraCategory];
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center justify-between gap-3 p-4 rounded-xl border transition-colors ${
                                qty > 0
                                  ? 'border-[#1A3A2A] bg-[#F1F5F0]'
                                  : 'border-[#E5E2D9] bg-[#F8F7F3]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#1B1E1B]">
                                  {item.name}
                                </p>
                                <p className="text-xs text-[#5C6F4E] tabular-nums mt-0.5">
                                  + {formatBRL(rule.price)} por unidade extra
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateExtra(activeExtraCategory, item, -1)
                                  }
                                  disabled={qty === 0}
                                  aria-label={`Remover extra ${item.name}`}
                                  className="w-10 h-10 rounded-lg border border-[#D4CFC3] bg-white flex items-center justify-center text-[#1B1E1B] disabled:opacity-35 hover:border-[#1A3A2A] cursor-pointer disabled:cursor-not-allowed"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="w-6 text-center text-sm font-semibold tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateExtra(activeExtraCategory, item, 1)
                                  }
                                  aria-label={`Adicionar extra ${item.name}`}
                                  className="w-10 h-10 rounded-lg border border-[#1A3A2A] bg-[#1A3A2A] text-white flex items-center justify-center hover:bg-[#12291E] cursor-pointer"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {/* Selected Extras Breakdown */}
                    {salad.extras.length > 0 && (
                      <div className="mt-6 pt-5 border-t border-[#E5E2D9]">
                        <h4 className="text-sm font-semibold text-[#1B1E1B] mb-3">
                          Adicionais selecionados ({formatBRL(pricing.extrasTotal)})
                        </h4>
                        <div className="space-y-2">
                          {salad.extras.map((extra) => {
                            const rule = config.extraPricing[extra.category];
                            const lineTotal = rule.price * extra.quantity;
                            return (
                              <div
                                key={`${extra.category}-${extra.ingredientId}`}
                                className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#F8F7F3] border border-[#E5E2D9] text-sm"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-medium text-[#1B1E1B] truncate">
                                    {extra.quantity}x {extra.ingredientName}
                                  </span>
                                  <span className="text-xs text-[#5A5F58] whitespace-nowrap">
                                    · {rule.singularLabel}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="font-semibold text-[#1A3A2A] tabular-nums">
                                    + {formatBRL(lineTotal)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveExtra(extra.category, extra.ingredientId)
                                    }
                                    aria-label={`Excluir adicional ${extra.ingredientName}`}
                                    className="p-1.5 text-[#5A5F58] hover:text-[#9E2A2B] transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Step 09: Full Review */}
            {currentStep === 8 && (
              <div>
                <div className="mb-6 pb-4 border-b border-[#E5E2D9]">
                  <p className="text-xs font-medium text-[#5C6F4E] mb-1">
                    09. Conferência da montagem
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B1E1B]">
                    Revise sua salada antes de adicionar
                  </h3>
                </div>

                <div className="space-y-4">
                  {/* Size Summary Row */}
                  <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F8F7F3] border border-[#E5E2D9]">
                    <div>
                      <p className="text-xs text-[#5A5F58]">Tamanho escolhido</p>
                      <p className="text-base font-semibold text-[#1B1E1B]">
                        {selectedSize.name} — {selectedSize.weightLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-[#1A3A2A] tabular-nums">
                        {selectedSize.price !== null ? formatBRL(selectedSize.price) : 'Sob consulta'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleJumpToStep(0)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1A3A2A] hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Alterar</span>
                      </button>
                    </div>
                  </div>

                  {/* Categories Review */}
                  <div className="divide-y divide-[#E5E2D9] rounded-xl border border-[#E5E2D9] bg-white">
                    {(
                      [
                        { step: 1, cat: 'base' },
                        { step: 2, cat: 'proteinas' },
                        { step: 3, cat: 'carboidrato' },
                        { step: 4, cat: 'vegetais' },
                        { step: 5, cat: 'complemento' },
                        { step: 6, cat: 'molho' },
                      ] as const
                    ).map(({ step, cat }) => {
                      const label = config.categoryLimits[cat].label;
                      const list = isCustomMode
                        ? salad.customQuantities
                            .filter((q) => q.category === cat && q.quantity > 0)
                            .map((q) => `${q.quantity}x ${q.ingredientName}`)
                        : salad[cat].map((id) => getIngredientName(config, cat, id));

                      return (
                        <div
                          key={cat}
                          className="flex items-start justify-between gap-4 p-4"
                        >
                          <div>
                            <p className="text-xs font-medium text-[#5A5F58] mb-0.5">{label}</p>
                            <p className="text-sm font-medium text-[#1B1E1B]">
                              {list.length > 0 ? list.join(', ') : 'Nenhum item selecionado'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleJumpToStep(step)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1A3A2A] hover:underline shrink-0 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                        </div>
                      );
                    })}

                    {/* Extras Review */}
                    {!isCustomMode && (
                      <div className="flex items-start justify-between gap-4 p-4">
                        <div className="flex-1">
                          <p className="text-xs font-medium text-[#5A5F58] mb-1">Adicionais</p>
                          {salad.extras.length === 0 ? (
                            <p className="text-sm text-[#5A5F58]">Sem adicionais</p>
                          ) : (
                            <ul className="space-y-1 text-sm text-[#1B1E1B]">
                              {salad.extras.map((extra) => {
                                const rule = config.extraPricing[extra.category];
                                return (
                                  <li
                                    key={`${extra.category}-${extra.ingredientId}`}
                                    className="flex items-center justify-between gap-3"
                                  >
                                    <span>
                                      {extra.quantity}x {extra.ingredientName} ({rule.singularLabel})
                                    </span>
                                    <span className="font-semibold text-[#1A3A2A] tabular-nums">
                                      + {formatBRL(rule.price * extra.quantity)}
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleJumpToStep(7)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1A3A2A] hover:underline shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Custom Pricing Notice */}
                  {isCustomMode && (
                    <div className="p-4 rounded-xl bg-[#F1F5F0] border border-[#C9D3C4] text-sm text-[#1B1E1B]">
                      <p className="font-semibold">
                        Valor personalizado. Consulte nossa equipe pelo WhatsApp.
                      </p>
                      <p className="text-[#4E534C] mt-0.5">
                        Ao finalizar seu pedido, nossa equipe receberá suas escolhas exatas e
                        confirmará o valor pelo WhatsApp.
                      </p>
                    </div>
                  )}

                  {/* Quantity & Unit Price */}
                  {!editingSaladItem && (
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#F8F7F3] border border-[#E5E2D9]">
                      <div>
                        <p className="text-xs text-[#5A5F58]">Quantidade desta salada</p>
                        <p className="text-sm font-medium text-[#1B1E1B]">
                          Você pode montar outras combinações depois
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSaladQuantity((q) => Math.max(1, q - 1))}
                          disabled={saladQuantity <= 1}
                          aria-label="Diminuir quantidade"
                          className="w-10 h-10 rounded-lg border border-[#D4CFC3] bg-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center text-base font-semibold tabular-nums">
                          {saladQuantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSaladQuantity((q) => q + 1)}
                          aria-label="Aumentar quantidade"
                          className="w-10 h-10 rounded-lg border border-[#1A3A2A] bg-[#1A3A2A] text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Inline Validation Error */}
            {validationError && (
              <div
                role="alert"
                className="mt-5 p-3.5 rounded-xl bg-[#FDF2F2] border border-[#E5B8B8] flex items-start gap-2.5 text-sm text-[#7A1E1E]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Bottom Navigation Controls */}
            <div className="mt-8 pt-5 border-t border-[#E5E2D9] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleBack}
                disabled={currentStep === 0}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold border border-[#C9C4B8] bg-white text-[#1B1E1B] hover:border-[#1A3A2A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>VOLTAR</span>
              </button>

              <div className="flex flex-wrap items-center gap-3 ml-auto">
                {currentStep < 8 && isAllRequiredComplete && currentStep !== 7 && (
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(8)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold border border-[#1A3A2A] bg-white text-[#1A3A2A] hover:bg-[#F1F5F0] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span>REVISAR MINHA SALADA</span>
                  </button>
                )}

                {currentStep < 8 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-[#1A3A2A] text-white hover:bg-[#12291E] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <span>{currentStep === 7 ? 'REVISAR MINHA SALADA' : 'CONTINUAR'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAddOrSaveToCart}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-lg text-sm font-semibold bg-[#1A3A2A] text-white hover:bg-[#12291E] transition-colors cursor-pointer min-h-[46px]"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>
                      {editingSaladItem ? 'SALVAR ALTERAÇÕES' : 'ADICIONAR AO CARRINHO'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Real-Time Summary Sidebar */}
          <aside
            aria-label="Resumo em tempo real da salada"
            className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E2D9] p-5 sm:p-6 lg:sticky lg:top-24"
          >
            <div className="pb-4 border-b border-[#E5E2D9] flex items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#5C6F4E]">Resumo em tempo real</p>
                <h3 className="font-serif text-2xl font-semibold text-[#1B1E1B]">
                  {selectedSize.name}
                </h3>
              </div>
              <span className="text-xs font-medium text-[#5A5F58]">
                {selectedSize.weightLabel}
              </span>
            </div>

            <div className="py-4 space-y-3 text-sm divide-y divide-[#F0EDE5]">
              {(
                [
                  { step: 1, cat: 'base' },
                  { step: 2, cat: 'proteinas' },
                  { step: 3, cat: 'carboidrato' },
                  { step: 4, cat: 'vegetais' },
                  { step: 5, cat: 'complemento' },
                  { step: 6, cat: 'molho' },
                ] as const
              ).map(({ step, cat }) => {
                const label = config.categoryLimits[cat].label;
                const selectedNames = isCustomMode
                  ? salad.customQuantities
                      .filter((q) => q.category === cat && q.quantity > 0)
                      .map((q) => `${q.quantity}x ${q.ingredientName}`)
                  : salad[cat].map((id) => getIngredientName(config, cat, id));

                return (
                  <div key={cat} className="pt-3 first:pt-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#5A5F58]">{label}</p>
                      <p
                        className={`text-sm mt-0.5 ${
                          selectedNames.length > 0
                            ? 'font-medium text-[#1B1E1B]'
                            : 'text-[#8C9089]'
                        }`}
                      >
                        {selectedNames.length > 0
                          ? selectedNames.join(', ')
                          : !isCustomMode && config.categoryLimits[cat].min === 0
                            ? `Opcional (até ${config.categoryLimits[cat].max})`
                            : 'A escolher'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJumpToStep(step)}
                      className="text-xs font-medium text-[#1A3A2A] hover:underline shrink-0 cursor-pointer"
                    >
                      {selectedNames.length > 0 ? 'Alterar' : 'Escolher'}
                    </button>
                  </div>
                );
              })}

              {!isCustomMode && (
                <div className="pt-3">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-[#5A5F58]">Adicionais</p>
                    <button
                      type="button"
                      onClick={() => handleJumpToStep(7)}
                      className="text-xs font-medium text-[#1A3A2A] hover:underline cursor-pointer"
                    >
                      {salad.extras.length > 0 ? 'Gerenciar' : 'Incluir'}
                    </button>
                  </div>
                  {salad.extras.length === 0 ? (
                    <p className="text-xs text-[#8C9089]">Nenhum adicional incluído</p>
                  ) : (
                    <ul className="space-y-1.5 mt-1.5">
                      {salad.extras.map((extra) => {
                        const rule = config.extraPricing[extra.category];
                        return (
                          <li
                            key={`${extra.category}-${extra.ingredientId}`}
                            className="flex items-center justify-between gap-2 text-xs text-[#1B1E1B]"
                          >
                            <span className="truncate">
                              {extra.quantity}x {extra.ingredientName}
                            </span>
                            <span className="font-semibold text-[#1A3A2A] tabular-nums shrink-0">
                              + {formatBRL(rule.price * extra.quantity)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Price Breakdown Footer */}
            <div className="pt-4 border-t border-[#E5E2D9] space-y-2">
              {!pricing.isCustomPricing && pricing.basePrice !== null && pricing.unitTotal !== null ? (
                <>
                  <div className="flex items-center justify-between text-xs text-[#5A5F58]">
                    <span>Base ({selectedSize.name})</span>
                    <span className="tabular-nums">{formatBRL(pricing.basePrice)}</span>
                  </div>
                  {pricing.extrasTotal > 0 && (
                    <div className="flex items-center justify-between text-xs text-[#5A5F58]">
                      <span>Adicionais</span>
                      <span className="tabular-nums">+ {formatBRL(pricing.extrasTotal)}</span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between pt-2 border-t border-[#F0EDE5]">
                    <span className="text-sm font-semibold text-[#1B1E1B]">
                      {saladQuantity > 1 ? `Total (${saladQuantity}x)` : 'Valor da salada'}
                    </span>
                    <span className="text-xl font-semibold text-[#1A3A2A] tabular-nums">
                      {formatBRL(pricing.unitTotal * saladQuantity)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="pt-1">
                  <p className="text-sm font-semibold text-[#1A3A2A]">
                    Valor sob consulta
                  </p>
                  <p className="text-xs text-[#5A5F58] mt-0.5">
                    Consulte nossa equipe pelo WhatsApp para confirmação do valor.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
