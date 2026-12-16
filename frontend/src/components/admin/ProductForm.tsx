import type { AbaAdmin, AdminProductFormModel } from '../../types/adminDashboard';

interface ProductFormProps {
  abaAdmin: AbaAdmin;
  model: AdminProductFormModel;
}

export function ProductForm({ abaAdmin, model }: ProductFormProps) {
  const {
    handleCriarProduto,
    novoNome,
    setNovoNome,
    novoPreco,
    setNovoPreco,
    novaCategoria,
    setNovaCategoria,
    novaComposicao,
    setNovaComposicao,
    novaImagemArquivo,
    setNovaImagemArquivo,
    imagemInputRef,
    avisar,
    novaImagemPreview,
    novasVariantes,
    setNovasVariantes,
    avisosSkuNovasVariantes,
    novaDescricao,
    setNovaDescricao,
    salvandoProduto,
    formatarMoeda,
    fallbackImage,
  } = model;
  const temSkuRepetido = avisosSkuNovasVariantes.some(Boolean);

  return <>
            {abaAdmin === 'catalogo' && (
            <section className="lg:col-span-5 bg-white p-6 rounded-xl border border-stone-200 h-fit">
              <h2 className="text-lg font-medium mb-4">Cadastrar Nova Peça</h2>
              <form onSubmit={handleCriarProduto} className="space-y-3.5">
                <div>
                  <label className="block text-xs text-stone-500 mb-1">Nome da Peça *</label>
                  <input
                    required
                    placeholder="Ex: Camisa Linho Puro Corte Reto"
                    value={novoNome}
                    onChange={(e) => setNovoNome(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-stone-500 mb-1">Preço Base (R$) *</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="249.90"
                      value={novoPreco}
                      onChange={(e) => setNovoPreco(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-stone-500 mb-1">Categoria *</label>
                    <select
                      value={novaCategoria}
                      onChange={(e) => setNovaCategoria(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                    >
                      <option>Camisas & Tops</option>
                      <option>Calças & Alfaiataria</option>
                      <option>Vestidos</option>
                      <option>Casacos & Blazers</option>
                      <option>Acessórios</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Composição Têxtil</label>
                  <input
                    placeholder="Ex: 100% Linho • Lavagem delicada"
                    value={novaComposicao}
                    onChange={(e) => setNovaComposicao(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Imagem do Produto</label>
                  <input
                    ref={imagemInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const arquivo = e.currentTarget.files?.[0];
                      if (!arquivo) return;
                      if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) {
                        e.currentTarget.value = '';
                        avisar('erro', 'Escolha uma imagem JPG, PNG ou WEBP.');
                        return;
                      }
                      if (arquivo.size > 5 * 1024 * 1024) {
                        e.currentTarget.value = '';
                        avisar('erro', 'A imagem deve ter no máximo 5 MB.');
                        return;
                      }
                      setNovaImagemArquivo(arquivo);
                    }}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm file:mr-3 file:rounded-md file:border-0 file:bg-stone-100 file:px-3 file:py-1.5 file:text-xs"
                  />
                  <p className="mt-1 text-[11px] text-stone-400">JPG, PNG ou WEBP • até 5 MB</p>
                  {novaImagemArquivo && (
                    <button
                      type="button"
                      onClick={() => {
                        setNovaImagemArquivo(null);
                        if (imagemInputRef.current) imagemInputRef.current.value = '';
                      }}
                      className="mt-1 text-xs text-rose-700 underline"
                    >
                      Remover imagem selecionada
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-stone-500">
                    Prévia na vitrine
                  </p>
                  <article className="mx-auto max-w-[220px] overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
                    <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
                      <img
                        src={novaImagemPreview || fallbackImage}
                        alt={novoNome.trim() || 'Prévia da imagem do produto'}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2 top-2 rounded bg-white/90 px-2 py-1 text-[10px] uppercase tracking-wider text-stone-700">
                        {novaCategoria}
                      </span>
                    </div>
                    <div className="p-3">
                      <h3 className="truncate text-sm font-medium text-stone-900">
                        {novoNome.trim() || 'Nome da peça'}
                      </h3>
                      <p className="mt-1 text-sm text-stone-600">
                        {formatarMoeda(Number(novoPreco) || 0)}
                      </p>
                      <p className="mt-1 truncate text-xs text-stone-400">
                        {novasVariantes[0]?.cor || 'Cor'} · {novasVariantes[0]?.tamanho || 'Tamanho'}
                      </p>
                    </div>
                  </article>
                </div>

                <div>
                  <label className="block text-xs text-stone-500 mb-1">Descrição</label>
                  <textarea
                    rows={2}
                    placeholder="Caimento leve, botões em madrepérola..."
                    value={novaDescricao}
                    onChange={(e) => setNovaDescricao(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div className="pt-2 border-t border-stone-100">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-stone-600">
                      Grade de Variantes (SKUs)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setNovasVariantes((prev) => [
                          ...prev,
                          { sku: '', cor: 'Preto', tamanho: 'G', quantidadeEstoque: 5, imagemUrl: '' },
                        ])
                      }
                      className="text-xs underline text-stone-700 hover:text-stone-950"
                    >
                      + Adicionar SKU
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {novasVariantes.map((v, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-stone-50 rounded-lg border border-stone-200 space-y-2"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            required
                            placeholder="SKU (ex: CAM-LIN-M)"
                            value={v.sku}
                            aria-invalid={avisosSkuNovasVariantes[idx] ? true : undefined}
                            aria-describedby={avisosSkuNovasVariantes[idx] ? `aviso-sku-${idx}` : undefined}
                            onChange={(e) => {
                              const copia = [...novasVariantes];
                              copia[idx].sku = e.target.value;
                              setNovasVariantes(copia);
                            }}
                            className={`px-2.5 py-1.5 bg-white border rounded text-xs ${
                              avisosSkuNovasVariantes[idx] ? 'border-red-500' : 'border-stone-300'
                            }`}
                          />
                          <input
                            required
                            placeholder="Cor (ex: Off-White)"
                            value={v.cor}
                            onChange={(e) => {
                              const copia = [...novasVariantes];
                              copia[idx].cor = e.target.value;
                              setNovasVariantes(copia);
                            }}
                            className="px-2.5 py-1.5 bg-white border border-stone-300 rounded text-xs"
                          />
                        </div>
                        {avisosSkuNovasVariantes[idx] && (
                          <p id={`aviso-sku-${idx}`} role="alert" className="text-xs text-red-700">
                            {avisosSkuNovasVariantes[idx]} Use outro código.
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={v.tamanho}
                            onChange={(e) => {
                              const copia = [...novasVariantes];
                              copia[idx].tamanho = e.target.value;
                              setNovasVariantes(copia);
                            }}
                            className="px-2.5 py-1.5 bg-white border border-stone-300 rounded text-xs"
                          >
                            <option>PP</option>
                            <option>P</option>
                            <option>M</option>
                            <option>G</option>
                            <option>GG</option>
                            <option>Único</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            required
                            placeholder="Estoque"
                            value={v.quantidadeEstoque}
                            onChange={(e) => {
                              const copia = [...novasVariantes];
                              copia[idx].quantidadeEstoque = Number(e.target.value);
                              setNovasVariantes(copia);
                            }}
                            className="px-2.5 py-1.5 bg-white border border-stone-300 rounded text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={salvandoProduto || temSkuRepetido}
                  className="w-full py-2.5 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {salvandoProduto ? 'Salvando produto...' : 'Salvar Peça no Catálogo'}
                </button>
              </form>
            </section>
            )}


  </>;
}
