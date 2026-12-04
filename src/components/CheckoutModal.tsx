import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  MessageCircle,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreConfig } from '../context/StoreContext';
import type {
  BeverageCartItem,
  CheckoutFormData,
  IngredientCategory,
  SaladCartItem,
} from '../types/nabitte';
import {
  calculateCartTotals,
  calculateSaladUnitPrice,
  formatBRL,
  formatCepMask,
  formatPhoneMask,
  getIngredientName,
} from '../utils/orderMath';
import { buildWhatsAppOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp';

const INITIAL_CHECKOUT_FORM: CheckoutFormData = {
  customerName: '',
  customerPhone: '',
  receivingMode: 'entrega',
  address: {
    cep: '',
    street: '',
    number: '',
    neighborhood: '',
    complement: '',
    reference: '',
  },
  paymentMethod: 'pix',
  needsChange: false,
  changeFor: '',
  notes: '',
};

export function CheckoutModal() {
  const { config } = useStoreConfig();
  const { items, isCheckoutOpen, closeCheckout, clearCart } = useCart();

  const [step, setStep] = useState<'form' | 'review'>('form');
  const [form, setForm] = useState<CheckoutFormData>(INITIAL_CHECKOUT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [whatsappClicked, setWhatsappClicked] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  // Reset modal sub-step when reopened
  useEffect(() => {
    if (isCheckoutOpen) {
      setStep('form');
      setErrors({});
      setWhatsappClicked(false);
      setCopiedMessage(false);
    }
  }, [isCheckoutOpen]);

  useEffect(() => {
    if (!isCheckoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCheckout();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCheckoutOpen, closeCheckout]);

  const enabledPayments = useMemo(
    () => config.paymentMethods.filter((p) => p.enabled),
    [config.paymentMethods]
  );

  // Keep default payment method valid if config changes
  useEffect(() => {
    if (
      enabledPayments.length > 0 &&
      !enabledPayments.some((p) => p.id === form.paymentMethod)
    ) {
      setForm((prev) => ({ ...prev, paymentMethod: enabledPayments[0].id }));
    }
  }, [enabledPayments, form.paymentMethod]);

  const isDelivery = form.receivingMode === 'entrega';
  const totals = useMemo(
    () => calculateCartTotals(items, config, isDelivery),
    [items, config, isDelivery]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(items, form, config),
    [items, form, config]
  );

  const whatsappPreviewMessage = useMemo(
    () => buildWhatsAppOrderMessage(items, form, config),
    [items, form, config]
  );

  if (!isCheckoutOpen) return null;

  const validateForm = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (form.customerName.trim().length < 2) {
      nextErrors.customerName = 'Informe seu nome completo.';
    }

    const phoneDigits = form.customerPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      nextErrors.customerPhone = 'Informe um telefone/WhatsApp válido com DDD.';
    }

    if (form.receivingMode === 'entrega') {
      const cepDigits = form.address.cep.replace(/\D/g, '');
      if (cepDigits.length !== 8) {
        nextErrors.cep = 'Informe o CEP com 8 dígitos.';
      }
      if (!form.address.street.trim()) {
        nextErrors.street = 'Informe o nome da rua.';
      }
      if (!form.address.number.trim()) {
        nextErrors.number = 'Informe o número.';
      }
      if (!form.address.neighborhood.trim()) {
        nextErrors.neighborhood = 'Informe o bairro.';
      }
    }

    if (form.paymentMethod === 'dinheiro' && form.needsChange && !form.changeFor.trim()) {
      nextErrors.changeFor = 'Informe o valor para o qual deseja troco.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleGoToReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setStep('review');
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappPreviewMessage);
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleConfirmFinishedAndClear = () => {
    clearCart();
    closeCheckout();
  };

  const salads = items.filter((item): item is SaladCartItem => item.type === 'salad');
  const beverages = items.filter((item): item is BeverageCartItem => item.type === 'beverage');
  const categories: IngredientCategory[] = [
    'base',
    'proteinas',
    'carboidrato',
    'vegetais',
    'complemento',
    'molho',
  ];

  const selectedPaymentLabel =
    enabledPayments.find((p) => p.id === form.paymentMethod)?.label || form.paymentMethod;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Finalização de pedido NABITTÊ"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={closeCheckout}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl border border-[#E5E2D9] shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-[#E5E2D9] flex items-center justify-between gap-4 bg-[#F8F7F3]">
          <div>
            <p className="text-xs font-medium text-[#5C6F4E]">
              {step === 'form' ? 'Etapa 1 de 2 · Seus dados' : 'Etapa 2 de 2 · Conferência final'}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B1E1B]">
              {step === 'form' ? 'Finalizar Pedido' : 'Seu pedido está quase pronto!'}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeCheckout}
            aria-label="Fechar finalização"
            className="w-10 h-10 rounded-lg border border-[#E5E2D9] bg-white flex items-center justify-center text-[#1B1E1B] hover:bg-[#F1F5F0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {items.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base text-[#4E534C] mb-4">
                Seu carrinho está vazio no momento.
              </p>
              <button
                type="button"
                onClick={closeCheckout}
                className="px-5 py-2.5 rounded-lg bg-[#1A3A2A] text-white text-sm font-semibold cursor-pointer"
              >
                Voltar ao cardápio
              </button>
            </div>
          ) : step === 'form' ? (
            <form id="checkout-form" onSubmit={handleGoToReview} noValidate className="space-y-6">
              {/* Customer Data */}
              <div>
                <h3 className="text-sm font-semibold text-[#1B1E1B] mb-3">
                  Dados do cliente
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="customerName"
                      className="block text-xs font-medium text-[#4E534C] mb-1.5"
                    >
                      Nome completo *
                    </label>
                    <input
                      id="customerName"
                      type="text"
                      value={form.customerName}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, customerName: e.target.value }));
                        setErrors((prev) => ({ ...prev, customerName: '' }));
                      }}
                      placeholder="Ex: Ana Paula Silva"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4CFC3] bg-white text-sm text-[#1B1E1B] focus:outline-none focus:border-[#1A3A2A]"
                    />
                    {errors.customerName && (
                      <p className="text-xs text-[#7A1E1E] mt-1">{errors.customerName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customerPhone"
                      className="block text-xs font-medium text-[#4E534C] mb-1.5"
                    >
                      Telefone / WhatsApp *
                    </label>
                    <input
                      id="customerPhone"
                      type="tel"
                      value={form.customerPhone}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          customerPhone: formatPhoneMask(e.target.value),
                        }));
                        setErrors((prev) => ({ ...prev, customerPhone: '' }));
                      }}
                      placeholder="(47) 99999-9999"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4CFC3] bg-white text-sm text-[#1B1E1B] tabular-nums focus:outline-none focus:border-[#1A3A2A]"
                    />
                    {errors.customerPhone && (
                      <p className="text-xs text-[#7A1E1E] mt-1">{errors.customerPhone}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Receiving Mode */}
              <div className="pt-5 border-t border-[#E5E2D9]">
                <h3 className="text-sm font-semibold text-[#1B1E1B] mb-3">
                  Tipo de recebimento
                </h3>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, receivingMode: 'entrega' }))
                    }
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      form.receivingMode === 'entrega'
                        ? 'border-[#1A3A2A] bg-[#F1F5F0] text-[#1A3A2A]'
                        : 'border-[#E5E2D9] bg-[#F8F7F3] text-[#1B1E1B]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Entrega</p>
                    <p className="text-xs text-[#5A5F58] mt-0.5">
                      {config.deliveryFee !== null
                        ? `Taxa: ${formatBRL(config.deliveryFee)}`
                        : 'Taxa a confirmar'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, receivingMode: 'retirada' }))
                    }
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      form.receivingMode === 'retirada'
                        ? 'border-[#1A3A2A] bg-[#F1F5F0] text-[#1A3A2A]'
                        : 'border-[#E5E2D9] bg-[#F8F7F3] text-[#1B1E1B]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Retirada no estabelecimento</p>
                    <p className="text-xs text-[#5A5F58] mt-0.5">Sem taxa de entrega</p>
                  </button>
                </div>

                {form.receivingMode === 'entrega' && (
                  <div className="grid grid-cols-1 sm:grid-cols-6 gap-3.5 p-4 rounded-xl bg-[#F8F7F3] border border-[#E5E2D9]">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="cep"
                        className="block text-xs font-medium text-[#4E534C] mb-1"
                      >
                        CEP *
                      </label>
                      <input
                        id="cep"
                        type="text"
                        value={form.address.cep}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            address: {
                              ...prev.address,
                              cep: formatCepMask(e.target.value),
                            },
                          }));
                          setErrors((prev) => ({ ...prev, cep: '' }));
                        }}
                        placeholder="00000-000"
                        className="w-full px-3 py-2 rounded-lg border border-[#D4CFC3] bg-white text-sm tabular-nums focus:outline-none focus:border-[#1A3A2A]"
                      />
                      {errors.cep && (
                        <p className="text-xs text-[#7A1E1E] mt-1">{errors.cep}</p>
                      )}
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor="street"
                        className="block text-xs font-medium text-[#4E534C] mb-1"
                      >
                        Rua *
                      </label>
                      <input
                        id="street"
                        type="text"
                        value={form.address.street}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            address: { ...prev.address, street: e.target.value },
                          }));
                          setErrors((prev) => ({ ...prev, street: '' }));
                        }}
                        placeholder="Nome da rua ou avenida"
                        className="w-full px-3 py-2 rounded-lg border border-[#D4CFC3] bg-white text-sm focus:outline-none focus:border-[#1A3A2A]"
                      />
                      {errors.street && (
                        <p className="text-xs text-[#7A1E1E] mt-1">{errors.street}</p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="number"
                        className="block text-xs font-medium text-[#4E534C] mb-1"
                      >
                        Número *
                      </label>
                      <input
                        id="number"
                        type="text"
                        value={form.address.number}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            address: { ...prev.address, number: e.target.value },
                          }));
                          setErrors((prev) => ({ ...prev, number: '' }));
                        }}
                        placeholder="Ex: 120"
                        className="w-full px-3 py-2 rounded-lg border border-[#D4CFC3] bg-white text-sm focus:outline-none focus:border-[#1A3A2A]"
                      />
                      {errors.number && (
                        <p className="text-xs text-[#7A1E1E] mt-1">{errors.number}</p>
                      )}
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor="neighborhood"
                        className="block text-xs font-medium text-[#4E534C] mb-1"
                      >
                        Bairro *
                      </label>
                      <input
                        id="neighborhood"
                        type="text"
                        value={form.address.neighborhood}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            address: { ...prev.address, neighborhood: e.target.value },
                          }));
                          setErrors((prev) => ({ ...prev, neighborhood: '' }));
                        }}
                        placeholder="Nome do bairro"
                        className="w-full px-3 py-2 rounded-lg border border-[#D4CFC3] bg-white text-sm focus:outline-none focus:border-[#1A3A2A]"
                      />
                      {errors.neighborhood && (
                        <p className="text-xs text-[#7A1E1E] mt-1">{errors.neighborhood}</p>
                      )}
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor="complement"
                        className="block text-xs font-medium text-[#4E534C] mb-1"
                      >
                        Complemento
                      </label>
                      <input
                        id="complement"
                        type="text"
                        value={form.address.complement}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            address: { ...prev.address, complement: e.target.value },
                          }))
                        }
                        placeholder="Apto, bloco, sala..."
                        className="w-full px-3 py-2 rounded-lg border border-[#D4CFC3] bg-white text-sm focus:outline-none focus:border-[#1A3A2A]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label
                        htmlFor="reference"
                        className="block text-xs font-medium text-[#4E534C] mb-1"
                      >
                        Ponto de referência
                      </label>
                      <input
                        id="reference"
                        type="text"
                        value={form.address.reference}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            address: { ...prev.address, reference: e.target.value },
                          }))
                        }
                        placeholder="Próximo a..."
                        className="w-full px-3 py-2 rounded-lg border border-[#D4CFC3] bg-white text-sm focus:outline-none focus:border-[#1A3A2A]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div className="pt-5 border-t border-[#E5E2D9]">
                <h3 className="text-sm font-semibold text-[#1B1E1B] mb-3">
                  Forma de pagamento
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {enabledPayments.map((method) => {
                    const isSelected = form.paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, paymentMethod: method.id }))
                        }
                        aria-pressed={isSelected}
                        className={`px-3 py-3 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#1A3A2A] bg-[#1A3A2A] text-white'
                            : 'border-[#E5E2D9] bg-[#F8F7F3] text-[#1B1E1B] hover:border-[#9CA895]'
                        }`}
                      >
                        {method.label}
                      </button>
                    );
                  })}
                </div>

                {form.paymentMethod === 'dinheiro' && (
                  <div className="mt-4 p-4 rounded-xl bg-[#F8F7F3] border border-[#E5E2D9] space-y-3">
                    <p className="text-xs font-semibold text-[#1B1E1B]">Precisa de troco?</p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            needsChange: false,
                            changeFor: '',
                          }));
                          setErrors((prev) => ({ ...prev, changeFor: '' }));
                        }}
                        className={`px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          !form.needsChange
                            ? 'border-[#1A3A2A] bg-[#1A3A2A] text-white'
                            : 'border-[#D4CFC3] bg-white text-[#1B1E1B]'
                        }`}
                      >
                        Não precisa
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, needsChange: true }))
                        }
                        className={`px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          form.needsChange
                            ? 'border-[#1A3A2A] bg-[#1A3A2A] text-white'
                            : 'border-[#D4CFC3] bg-white text-[#1B1E1B]'
                        }`}
                      >
                        Sim, preciso de troco
                      </button>
                    </div>

                    {form.needsChange && (
                      <div>
                        <label
                          htmlFor="changeFor"
                          className="block text-xs font-medium text-[#4E534C] mb-1"
                        >
                          Troco para quanto? *
                        </label>
                        <input
                          id="changeFor"
                          type="text"
                          value={form.changeFor}
                          onChange={(e) => {
                            setForm((prev) => ({ ...prev, changeFor: e.target.value }));
                            setErrors((prev) => ({ ...prev, changeFor: '' }));
                          }}
                          placeholder="Ex: R$ 100,00"
                          className="w-full sm:w-56 px-3 py-2 rounded-lg border border-[#D4CFC3] bg-white text-sm focus:outline-none focus:border-[#1A3A2A]"
                        />
                        {errors.changeFor && (
                          <p className="text-xs text-[#7A1E1E] mt-1">{errors.changeFor}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="pt-5 border-t border-[#E5E2D9]">
                <label
                  htmlFor="notes"
                  className="block text-sm font-semibold text-[#1B1E1B] mb-2"
                >
                  Observações do pedido
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Ex: molho separado, sem cebola, interfonar na chegada..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4CFC3] bg-white text-sm text-[#1B1E1B] focus:outline-none focus:border-[#1A3A2A]"
                />
              </div>

              {Object.values(errors).some(Boolean) && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-[#FDF2F2] border border-[#E5B8B8] flex items-center gap-2 text-xs text-[#7A1E1E]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Preencha os campos obrigatórios destacados acima para avançar.</span>
                </div>
              )}
            </form>
          ) : (
            /* Step 2: Review Screen */
            <div className="space-y-5">
              {/* Post-WhatsApp Click Banner */}
              {whatsappClicked && (
                <div
                  role="status"
                  className="p-4 rounded-xl bg-[#F1F5F0] border border-[#1A3A2A] flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#1A3A2A] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#1A3A2A]">
                      Seu pedido está pronto! Agora é só tocar em ENVIAR no WhatsApp para
                      concluir.
                    </p>
                    <p className="text-[#4E534C] mt-1">
                      Se preferir, após enviar a mensagem no WhatsApp você pode limpar seu
                      carrinho abaixo.
                    </p>
                    <button
                      type="button"
                      onClick={handleConfirmFinishedAndClear}
                      className="mt-2.5 inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#1A3A2A] text-white text-xs font-semibold hover:bg-[#12291E] cursor-pointer"
                    >
                      Já enviei no WhatsApp — limpar carrinho
                    </button>
                  </div>
                </div>
              )}

              {/* Custom Pricing Warning if applicable */}
              {totals.hasCustomPricingItem && (
                <div className="p-4 rounded-xl bg-[#FDF8EE] border border-[#E6D4AD] flex items-start gap-2.5 text-sm text-[#5C4417]">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      Seu pedido inclui uma salada Nabittê Do Seu Jeito.
                    </p>
                    <p className="text-xs mt-0.5">
                      O preço desta salada depende da confirmação da nossa equipe pelo WhatsApp.
                    </p>
                  </div>
                </div>
              )}

              {/* Products Summary */}
              <div className="rounded-xl border border-[#E5E2D9] divide-y divide-[#E5E2D9]">
                {salads.map((salad, idx) => {
                  const size = config.saladSizes.find(
                    (s) => s.id === salad.configuration.sizeId
                  );
                  const pricing = calculateSaladUnitPrice(salad.configuration, config);
                  const isCustom = salad.configuration.sizeId === 'custom';

                  return (
                    <div key={salad.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-[#5C6F4E]">
                            Salada {idx + 1} · Qtd: {salad.quantity}
                          </p>
                          <h4 className="font-serif text-xl font-semibold text-[#1B1E1B]">
                            {size?.name} {size && !size.isCustomPricing ? `— ${size.weightLabel}` : ''}
                          </h4>
                        </div>
                        <p className="text-sm font-semibold text-[#1A3A2A] tabular-nums">
                          {pricing.unitTotal !== null
                            ? formatBRL(pricing.unitTotal * salad.quantity)
                            : 'Sob consulta'}
                        </p>
                      </div>

                      <div className="text-xs text-[#4E534C] space-y-1">
                        {categories.map((cat) => {
                          const list = isCustom
                            ? salad.configuration.customQuantities
                                .filter((q) => q.category === cat && q.quantity > 0)
                                .map((q) => `${q.quantity}x ${q.ingredientName}`)
                            : salad.configuration[cat].map((id) =>
                                getIngredientName(config, cat, id)
                              );
                          if (list.length === 0) return null;
                          return (
                            <p key={cat}>
                              <strong className="text-[#1B1E1B]">
                                {config.categoryLimits[cat].label}:
                              </strong>{' '}
                              {list.join(', ')}
                            </p>
                          );
                        })}

                        {!isCustom && salad.configuration.extras.length > 0 && (
                          <div className="pt-1">
                            <p className="font-semibold text-[#1A3A2A]">Adicionais:</p>
                            {salad.configuration.extras.map((extra) => {
                              const rule = config.extraPricing[extra.category];
                              return (
                                <p key={`${extra.category}-${extra.ingredientId}`}>
                                  - {extra.quantity}x {extra.ingredientName} (
                                  {formatBRL(rule.price * extra.quantity)})
                                </p>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {beverages.map((bev) => (
                  <div
                    key={bev.id}
                    className="p-4 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#1B1E1B]">
                        {bev.quantity}x{' '}
                        {bev.productId === 'suco-polpa'
                          ? `Suco de ${bev.variantName} (${bev.volume})`
                          : `${bev.variantName} (${bev.volume})`}
                      </p>
                      <p className="text-xs text-[#5A5F58] tabular-nums">
                        {formatBRL(bev.unitPrice)} cada
                      </p>
                    </div>
                    <span className="font-semibold text-[#1A3A2A] tabular-nums">
                      {formatBRL(bev.unitPrice * bev.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Customer & Payment Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="p-4 rounded-xl bg-[#F8F7F3] border border-[#E5E2D9] space-y-1">
                  <p className="text-xs font-semibold text-[#5C6F4E]">Cliente e Recebimento</p>
                  <p className="font-semibold text-[#1B1E1B]">{form.customerName}</p>
                  <p className="text-[#4E534C] tabular-nums">{form.customerPhone}</p>
                  <p className="text-[#1B1E1B] pt-1 font-medium">
                    {isDelivery ? 'Entrega' : 'Retirada no estabelecimento'}
                  </p>
                  {isDelivery && (
                    <p className="text-[#4E534C]">
                      {form.address.street}, {form.address.number} — {form.address.neighborhood}{' '}
                      (CEP {form.address.cep})
                      {form.address.complement ? ` · ${form.address.complement}` : ''}
                      {form.address.reference ? ` · Ref: ${form.address.reference}` : ''}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#F8F7F3] border border-[#E5E2D9] space-y-1">
                  <p className="text-xs font-semibold text-[#5C6F4E]">Pagamento e Observações</p>
                  <p className="font-semibold text-[#1B1E1B]">{selectedPaymentLabel}</p>
                  {form.paymentMethod === 'dinheiro' && (
                    <p className="text-[#4E534C]">
                      Troco:{' '}
                      {form.needsChange && form.changeFor ? `Para ${form.changeFor}` : 'Não precisa'}
                    </p>
                  )}
                  {form.notes.trim() && (
                    <p className="text-[#4E534C] pt-1">Obs: {form.notes.trim()}</p>
                  )}
                </div>
              </div>

              {/* Financial Summary */}
              <div className="p-4 rounded-xl bg-[#F1F5F0] border border-[#C9D3C4] space-y-2 text-sm">
                <div className="flex justify-between text-[#4E534C]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#1B1E1B] tabular-nums">
                    {totals.hasCustomPricingItem && totals.knownSubtotal === 0
                      ? 'Sob consulta'
                      : totals.hasCustomPricingItem
                        ? `${formatBRL(totals.knownSubtotal)} + sob consulta`
                        : formatBRL(totals.knownSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#4E534C]">
                  <span>Entrega</span>
                  <span className="font-semibold text-[#1B1E1B] tabular-nums">
                    {!isDelivery
                      ? 'Retirada (R$ 0,00)'
                      : totals.deliveryFee !== null
                        ? formatBRL(totals.deliveryFee)
                        : 'A confirmar com a equipe'}
                  </span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-[#C9D3C4]">
                  <span className="font-semibold text-[#1B1E1B]">Total</span>
                  <span className="text-xl font-semibold text-[#1A3A2A] tabular-nums">
                    {totals.hasCustomPricingItem
                      ? totals.knownTotal > 0
                        ? `${formatBRL(totals.knownTotal)} + item sob consulta`
                        : 'Sob consulta'
                      : isDelivery && totals.deliveryFee === null
                        ? `${formatBRL(totals.knownTotal)} (+ taxa de entrega)`
                        : formatBRL(totals.knownTotal)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#5A5F58]">
                <span>WhatsApp NABITTÊ: {config.whatsappDisplay}</span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1.5 font-medium text-[#1A3A2A] hover:underline cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedMessage ? 'Mensagem copiada!' : 'Copiar resumo'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {items.length > 0 && (
          <div className="px-5 sm:px-7 py-4 border-t border-[#E5E2D9] bg-[#F8F7F3] flex flex-wrap items-center justify-between gap-3">
            {step === 'form' ? (
              <>
                <button
                  type="button"
                  onClick={closeCheckout}
                  className="px-4 py-2.5 rounded-lg border border-[#C9C4B8] bg-white text-sm font-medium text-[#1B1E1B] cursor-pointer"
                >
                  Voltar ao carrinho
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  className="inline-flex items-center gap-2 bg-[#1A3A2A] text-white px-6 py-3 rounded-lg text-sm font-semibold hover:bg-[#12291E] transition-colors cursor-pointer"
                >
                  <span>REVISAR PEDIDO</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#C9C4B8] bg-white text-sm font-medium text-[#1B1E1B] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Editar dados</span>
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setWhatsappClicked(true)}
                  className="inline-flex items-center justify-center gap-2.5 bg-[#1A3A2A] text-white px-6 py-3.5 rounded-lg text-sm font-semibold hover:bg-[#12291E] transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>FINALIZAR PEDIDO NO WHATSAPP</span>
                </a>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
