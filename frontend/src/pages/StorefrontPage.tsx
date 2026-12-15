import type { Dispatch, SetStateAction } from 'react';
import type { Produto, VarianteProduto } from '../services/api';

interface StorefrontPageProps {
  abaAtiva: 'vitrine' | 'trocas' | 'admin';
  busca: string;
  setBusca: Dispatch<SetStateAction<string>>;
  categorias: string[];
  categoriaFiltro: string;
  setCategoriaFiltro: Dispatch<SetStateAction<string>>;
  carregando: boolean;
  produtosFiltrados: Produto[];
  obterVarianteAtiva: (produto: Produto) => VarianteProduto | undefined;
  setSelecaoCard: Dispatch<SetStateAction<Record<number, { cor?: string; tamanho?: string }>>>;
  setProdutoModal: Dispatch<SetStateAction<Produto | null>>;
  adicionarNaSacola: (produto: Produto) => void;
  fallbackImage: string;
  formatarMoeda: (valor: number | string) => string;
}

export function StorefrontPage(props: StorefrontPageProps) {
  const {
    abaAtiva,
    busca,
    setBusca,
    categorias,
    categoriaFiltro,
    setCategoriaFiltro,
    carregando,
    produtosFiltrados,
    obterVarianteAtiva,
    setSelecaoCard,
    setProdutoModal,
    adicionarNaSacola,
    fallbackImage,
    formatarMoeda,
  } = props;

  return <>
      {/* --------------------------------------------------------------------
          8.3 ABA 1: VITRINE EDITORIAL DO CLIENTE (/)
         -------------------------------------------------------------------- */}
      {abaAtiva === 'vitrine' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <section className="rounded-2xl bg-stone-900 text-stone-50 p-8 sm:p-12 mb-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-xs uppercase tracking-[0.25em] text-stone-400 mb-2">
                Coleção Essencial • Produção Própria
              </p>
              <h1 className="text-3xl sm:text-4xl font-light tracking-tight mb-3">
                Alfaiataria contemporânea & tecidos naturais.
              </h1>
              <p className="text-sm text-stone-300 leading-relaxed">
                Frete grátis nas compras acima de R$ 299,00 e primeira troca garantida em até 7
                dias corridos após o recebimento.
              </p>
            </div>
            <div className="w-full md:w-72">
              <input
                type="text"
                placeholder="Buscar peça ou tecido (ex: Linho)..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-stone-800 border border-stone-700 text-sm text-white placeholder-stone-400 focus:outline-none focus:border-stone-400"
              />
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-2 mb-8">
            {categorias.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoriaFiltro(cat)}
                className={`px-4 py-1.5 rounded-full text-xs uppercase tracking-wider transition ${
                  categoriaFiltro === cat
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {carregando ? (
            <p className="text-stone-500 text-sm">Carregando coleção...</p>
          ) : produtosFiltrados.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-12 text-center">
              <p className="text-stone-600">
                Nenhuma peça encontrada no catálogo no momento.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {produtosFiltrados.map((produto) => {
                const varianteAtiva = obterVarianteAtiva(produto);
                const coresDisponiveis = Array.from(
                  new Set(produto.variantes.map((v) => v.cor))
                );
                const corSelecionada = varianteAtiva?.cor || coresDisponiveis[0];
                const tamanhosDaCor = produto.variantes.filter((v) => v.cor === corSelecionada);
                const fotoExibida =
                  varianteAtiva?.imagemUrl || produto.imagemUrl || fallbackImage;

                return (
                  <article
                    key={produto.id}
                    className="group bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between hover:shadow-md transition"
                  >
                    <div>
                      <div
                        onClick={() => setProdutoModal(produto)}
                        className="relative aspect-[4/5] bg-stone-100 overflow-hidden cursor-pointer"
                      >
                        <img
                          src={fotoExibida}
                          alt={produto.nome}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = fallbackImage;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                        <span className="absolute top-3 left-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded text-[11px] uppercase tracking-wider text-stone-700">
                          {produto.categoria}
                        </span>
                        {varianteAtiva &&
                          varianteAtiva.quantidadeEstoque > 0 &&
                          varianteAtiva.quantidadeEstoque <= 3 && (
                            <span className="absolute bottom-3 left-3 bg-amber-900/90 text-white px-2.5 py-1 rounded text-[11px]">
                              Últimas {varianteAtiva.quantidadeEstoque} un.
                            </span>
                          )}
                      </div>

                      <div className="p-5">
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h2
                            onClick={() => setProdutoModal(produto)}
                            className="font-medium text-stone-900 cursor-pointer hover:underline"
                          >
                            {produto.nome}
                          </h2>
                          <span className="font-semibold text-stone-950 whitespace-nowrap">
                            {formatarMoeda(produto.precoBase)}
                          </span>
                        </div>
                        {produto.composicaoTextil && (
                          <p className="text-xs text-stone-500 mb-4">
                            {produto.composicaoTextil}
                          </p>
                        )}

                        <div className="mb-3">
                          <span className="block text-[11px] uppercase tracking-wider text-stone-400 mb-1.5">
                            Cor: <strong className="text-stone-700">{corSelecionada}</strong>
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {coresDisponiveis.map((cor) => (
                              <button
                                key={cor}
                                type="button"
                                onClick={() =>
                                  setSelecaoCard((prev) => ({
                                    ...prev,
                                    [produto.id]: { cor, tamanho: undefined },
                                  }))
                                }
                                className={`px-2.5 py-1 rounded text-xs border transition ${
                                  corSelecionada === cor
                                    ? 'border-stone-900 bg-stone-900 text-white'
                                    : 'border-stone-200 text-stone-700 hover:border-stone-400'
                                }`}
                              >
                                {cor}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <span className="text-[11px] uppercase tracking-wider text-stone-400">
                              Tamanho
                            </span>
                            <button
                              type="button"
                              onClick={() => setProdutoModal(produto)}
                              className="text-[11px] underline text-stone-500 hover:text-stone-900"
                            >
                              Guia de medidas
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {tamanhosDaCor.map((v) => {
                              const esgotado = v.quantidadeEstoque <= 0;
                              const selecionado = varianteAtiva?.id === v.id;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  disabled={esgotado}
                                  onClick={() =>
                                    setSelecaoCard((prev) => ({
                                      ...prev,
                                      [produto.id]: { cor: corSelecionada, tamanho: v.tamanho },
                                    }))
                                  }
                                  className={`w-10 h-9 rounded text-xs font-medium border transition ${
                                    esgotado
                                      ? 'border-stone-100 bg-stone-50 text-stone-300 line-through cursor-not-allowed'
                                      : selecionado
                                        ? 'border-stone-900 bg-stone-900 text-white'
                                        : 'border-stone-200 text-stone-800 hover:border-stone-900'
                                  }`}
                                >
                                  {v.tamanho}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 pb-5">
                      <button
                        type="button"
                        disabled={!varianteAtiva || varianteAtiva.quantidadeEstoque <= 0}
                        onClick={() => adicionarNaSacola(produto)}
                        className="w-full py-2.5 rounded-lg bg-stone-900 text-white text-xs uppercase tracking-widest font-medium hover:bg-stone-800 disabled:bg-stone-300 transition"
                      >
                        {!varianteAtiva || varianteAtiva.quantidadeEstoque <= 0
                          ? 'Esgotado'
                          : 'Adicionar à Sacola'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}


  </>;
}
