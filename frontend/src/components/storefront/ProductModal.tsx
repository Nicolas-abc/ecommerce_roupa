import type { StorefrontState } from '../../types/storefront';
import { FALLBACK_IMG, formatarMoeda } from '../../utils/display';

type ProductModalProps = Pick<StorefrontState, 'produtoModal' | 'setProdutoModal' | 'obterVarianteAtiva' | 'adicionarNaSacola'>;

/** Detalhes da peça com guia de medidas. */
export function ProductModal({ produtoModal, setProdutoModal, obterVarianteAtiva, adicionarNaSacola }: ProductModalProps) {
  return (
    <>
      {produtoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto md:max-h-none md:overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-xl">
            <div className="bg-stone-100 aspect-[4/3] sm:aspect-[4/5] md:aspect-auto">
              <img
                src={
                  obterVarianteAtiva(produtoModal)?.imagemUrl ||
                  produtoModal.imagemUrl ||
                  FALLBACK_IMG
                }
                alt={produtoModal.nome}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG;
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <span className="text-[11px] uppercase tracking-wider text-stone-400">
                    {produtoModal.categoria}
                  </span>
                  <button
                    onClick={() => setProdutoModal(null)}
                    className="p-3 -m-3 text-stone-400 hover:text-stone-900 text-lg font-bold"
                  >
                    ×
                  </button>
                </div>
                <h2 className="text-xl font-medium mt-1">{produtoModal.nome}</h2>
                <p className="text-lg font-semibold mt-1">
                  {formatarMoeda(produtoModal.precoBase)}
                </p>
                {produtoModal.descricao && (
                  <p className="text-xs text-stone-600 mt-3 leading-relaxed">
                    {produtoModal.descricao}
                  </p>
                )}

                <div className="mt-5 pt-4 border-t border-stone-200">
                  <p className="text-xs uppercase tracking-wider font-medium text-stone-700 mb-2">
                    Guia de Medidas (cm)
                  </p>
                  <table className="w-full text-[11px] text-left border border-stone-200">
                    <thead className="bg-stone-50 text-stone-600">
                      <tr>
                        <th className="p-1.5 border-b">Tam</th>
                        <th className="p-1.5 border-b">Busto/Tórax</th>
                        <th className="p-1.5 border-b">Cintura</th>
                        <th className="p-1.5 border-b">Quadril</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      <tr>
                        <td className="p-1.5 font-medium">P</td>
                        <td className="p-1.5">88 - 92</td>
                        <td className="p-1.5">70 - 74</td>
                        <td className="p-1.5">96 - 100</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 font-medium">M</td>
                        <td className="p-1.5">93 - 98</td>
                        <td className="p-1.5">75 - 80</td>
                        <td className="p-1.5">101 - 106</td>
                      </tr>
                      <tr>
                        <td className="p-1.5 font-medium">G</td>
                        <td className="p-1.5">99 - 104</td>
                        <td className="p-1.5">81 - 86</td>
                        <td className="p-1.5">107 - 112</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <button
                type="button"
                disabled={
                  !obterVarianteAtiva(produtoModal) ||
                  (obterVarianteAtiva(produtoModal)?.quantidadeEstoque ?? 0) <= 0
                }
                onClick={() => adicionarNaSacola(produtoModal)}
                className="mt-6 w-full py-3 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-stone-800 disabled:bg-stone-300"
              >
                {(obterVarianteAtiva(produtoModal)?.quantidadeEstoque ?? 0) <= 0
                  ? 'Combinação Esgotada'
                  : 'Adicionar Seleção à Sacola'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
