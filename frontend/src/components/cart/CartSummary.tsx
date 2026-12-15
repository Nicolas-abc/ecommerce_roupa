import type { StorefrontState } from '../../types/storefront';
import { formatarMoeda } from '../../utils/display';

type CartSummaryProps = Pick<StorefrontState, 'sacola' | 'subtotalSacola' | 'buscandoFrete' | 'freteDisponivel' | 'freteSacola' | 'totalSacola' | 'checkoutAberto' | 'setCheckoutAberto'>;

/** Resumo de valores da sacola e botão para ir ao pagamento. */
export function CartSummary({ sacola, subtotalSacola, buscandoFrete, freteDisponivel, freteSacola, totalSacola, checkoutAberto, setCheckoutAberto }: CartSummaryProps) {
  return (
    <>
      {sacola.length > 0 && (
        <div className="pt-4 border-t border-stone-200 space-y-2 text-sm">
          <div className="flex justify-between text-stone-500">
            <span>Subtotal</span>
            <span>{formatarMoeda(subtotalSacola)}</span>
          </div>
          <div className="flex justify-between text-stone-500">
            <span>Frete {subtotalSacola >= 299 ? '(Grátis ≥ R$ 299)' : '(estimativa acadêmica)'}</span>
            <span>{buscandoFrete ? 'Calculando...' : freteDisponivel ? freteSacola === 0 ? 'Grátis' : formatarMoeda(freteSacola) : subtotalSacola >= 299 ? 'Grátis' : 'Informe o CEP'}</span>
          </div>
          <div className="flex justify-between font-semibold text-base pt-2 border-t border-stone-100">
            <span>Total</span>
            <span>{formatarMoeda(totalSacola)}</span>
          </div>
          {!checkoutAberto && (
            <button
              type="button"
              onClick={() => setCheckoutAberto(true)}
              className="mt-3 w-full py-3 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-stone-800"
            >
              Ir para Pagamento
            </button>
          )}
        </div>
      )}
    </>
  );
}
