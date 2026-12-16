import type { AbaAdmin, AdminInventoryModel } from '../../types/adminDashboard';

interface InventoryPanelProps {
  abaAdmin: AbaAdmin;
  model: AdminInventoryModel;
}

export function InventoryPanel({ abaAdmin, model }: InventoryPanelProps) {
  const {
    produtos,
    formatarMoeda,
    setProdutoParaVariante,
    setProdutoEmEdicao,
    handleExcluirProduto,
    handleAjustarEstoque,
  } = model;

  return <>
              {abaAdmin === 'catalogo' && (
              <section className="bg-white p-6 rounded-xl border border-stone-200">
                <h2 className="text-lg font-medium mb-4">Inventário por Peça & SKU</h2>
                {produtos.length === 0 ? (
                  <p className="text-sm text-stone-500">Nenhuma peça cadastrada ainda.</p>
                ) : (
                  <div className="space-y-4">
                    {produtos.map((prod) => (
                      <div
                        key={prod.id}
                        className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-3"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <h3 className="font-medium text-stone-900">{prod.nome}</h3>
                            <p className="text-xs text-stone-500">
                              {prod.categoria} • {formatarMoeda(prod.precoBase)}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setProdutoEmEdicao(prod)}
                              className="px-2.5 py-1 text-xs rounded border border-stone-300 bg-white hover:bg-stone-100"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setProdutoParaVariante(prod)}
                              className="px-2.5 py-1 text-xs rounded border border-stone-300 bg-white hover:bg-stone-100"
                            >
                              + Variante
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExcluirProduto(prod)}
                              className="px-2.5 py-1 text-xs rounded border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100"
                            >
                              Excluir
                            </button>
                          </div>
                        </div>

                        <div className="divide-y divide-stone-200 bg-white rounded-lg border border-stone-200">
                          {prod.variantes.map((v) => (
                            <div
                              key={v.id}
                              className="px-3 py-2 flex items-center justify-between text-xs"
                            >
                              <div>
                                <span className="font-mono font-semibold text-stone-800">
                                  {v.sku}
                                </span>{' '}
                                — {v.cor} ({v.tamanho})
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAjustarEstoque(v.sku, v.quantidadeEstoque - 1)
                                  }
                                  className="w-9 h-9 md:w-6 md:h-6 rounded border border-stone-300 hover:bg-stone-100"
                                >
                                  -
                                </button>
                                <span
                                  className={`w-12 text-center font-semibold ${
                                    v.quantidadeEstoque <= 3 ? 'text-amber-600' : 'text-stone-900'
                                  }`}
                                >
                                  {v.quantidadeEstoque} un.
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAjustarEstoque(v.sku, v.quantidadeEstoque + 1)
                                  }
                                  className="w-9 h-9 md:w-6 md:h-6 rounded border border-stone-300 hover:bg-stone-100"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
              )}


  </>;
}
