import type { useAdminPanel } from '../../hooks/useAdminPanel';

interface VariantModalProps {
  variantModal: ReturnType<typeof useAdminPanel>['variantModal'];
}

/** Modal do lojista para adicionar uma variante a um produto existente. */
export function VariantModal({ variantModal }: VariantModalProps) {
  return (
    <>
      {variantModal.produtoParaVariante && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium">Nova Variante — {variantModal.produtoParaVariante.nome}</h3>
              <button
                onClick={() => variantModal.setProdutoParaVariante(null)}
                className="p-3 -m-3 text-stone-400 hover:text-stone-900 font-bold"
              >
                ×
              </button>
            </div>
            <form onSubmit={variantModal.handleAdicionarVariante} className="space-y-3">
              <input
                required
                placeholder="Código SKU (ex: CAM-LIN-AZL-P)"
                value={variantModal.varSku}
                aria-invalid={variantModal.avisoSkuVariante ? true : undefined}
                aria-describedby={variantModal.avisoSkuVariante ? 'aviso-sku-variante' : undefined}
                onChange={(e) => variantModal.setVarSku(e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg text-sm ${
                  variantModal.avisoSkuVariante ? 'border-red-500' : 'border-stone-300'
                }`}
              />
              {variantModal.avisoSkuVariante && (
                <p id="aviso-sku-variante" role="alert" className="-mt-1 text-xs text-red-700">
                  {variantModal.avisoSkuVariante} Use outro código.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Cor (ex: Azul Marinho)"
                  value={variantModal.varCor}
                  onChange={(e) => variantModal.setVarCor(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
                <select
                  value={variantModal.varTamanho}
                  onChange={(e) => variantModal.setVarTamanho(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                >
                  <option>PP</option>
                  <option>P</option>
                  <option>M</option>
                  <option>G</option>
                  <option>GG</option>
                  <option>Único</option>
                </select>
              </div>
              <input
                type="number"
                min={0}
                required
                placeholder="Quantidade em estoque"
                value={variantModal.varEstoque}
                onChange={(e) => variantModal.setVarEstoque(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <input
                placeholder="URL da foto específica desta cor (opcional)"
                value={variantModal.varImagem}
                onChange={(e) => variantModal.setVarImagem(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <button
                type="submit"
                disabled={Boolean(variantModal.avisoSkuVariante)}
                className="w-full py-2.5 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium disabled:cursor-not-allowed disabled:opacity-60"
              >
                Adicionar Variante
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
