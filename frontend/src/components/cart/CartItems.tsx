import type { StorefrontState } from '../../types/storefront';
import { FALLBACK_IMG, formatarMoeda } from '../../utils/display';

type CartItemsProps = Pick<StorefrontState, 'sacola' | 'pedidoParaPagamento' | 'alterarQtdSacola'>;

/** Itens da sacola, com ajuste de quantidade enquanto não há pedido criado. */
export function CartItems({ sacola, pedidoParaPagamento, alterarQtdSacola }: CartItemsProps) {
  return (
    <>
      {sacola.length === 0 ? (
        <p className="text-sm text-stone-500 py-12 text-center">
          Sua sacola está vazia no momento.
        </p>
      ) : (
        <div className="divide-y divide-stone-200 my-4">
          {sacola.map((item) => (
            <div key={item.variante.sku} className="py-3 flex gap-3 items-center">
              <img
                src={item.imagemCapa || FALLBACK_IMG}
                alt={item.nomeProduto}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG;
                }}
                className="w-14 h-16 object-cover rounded bg-stone-100"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.nomeProduto}</p>
                <p className="text-xs text-stone-500">
                  {item.variante.cor} • Tam {item.variante.tamanho}
                </p>
                <p className="text-xs font-semibold mt-0.5">
                  {formatarMoeda(item.precoUnitario * item.quantidade)}
                </p>
              </div>
              {!pedidoParaPagamento && <div className="flex items-center gap-1.5">
                <button
                  onClick={() => alterarQtdSacola(item.variante.sku, -1)}
                  className="w-9 h-9 md:w-6 md:h-6 border border-stone-300 rounded text-xs"
                >
                  -
                </button>
                <span className="text-xs w-5 text-center">{item.quantidade}</span>
                <button
                  onClick={() => alterarQtdSacola(item.variante.sku, 1)}
                  className="w-9 h-9 md:w-6 md:h-6 border border-stone-300 rounded text-xs"
                >
                  +
                </button>
              </div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
