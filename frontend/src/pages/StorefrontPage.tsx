import type { Dispatch, SetStateAction } from 'react';
import type { Produto, VarianteProduto } from '../services/api';
import { ProductCard } from '../components/storefront/ProductCard';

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

  const propsDoCard = { obterVarianteAtiva, setSelecaoCard, setProdutoModal, adicionarNaSacola, fallbackImage, formatarMoeda };
  // No celular, a vitrine completa vira fileiras deslizantes por categoria.
  const mostrarFileiras = categoriaFiltro === 'Todas' && !busca.trim();
  const fileiras = categorias
    .filter((categoria) => categoria !== 'Todas')
    .map((categoria) => ({ categoria, produtos: produtosFiltrados.filter((produto) => produto.categoria === categoria) }))
    .filter((fileira) => fileira.produtos.length > 0);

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
                className={`px-4 py-2 md:py-1.5 rounded-full text-xs uppercase tracking-wider transition ${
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
            <>
              {/* Celular, sem filtro nem busca: uma fileira deslizante por categoria */}
              {mostrarFileiras && (
                <div className="md:hidden space-y-8">
                  {fileiras.map(({ categoria, produtos }) => (
                    <section key={categoria} aria-label={categoria}>
                      <div className="flex items-baseline justify-between mb-3">
                        <h2 className="text-xs uppercase tracking-wider font-medium text-stone-700">
                          {categoria} <span className="font-normal text-stone-400">({produtos.length})</span>
                        </h2>
                        <button
                          type="button"
                          onClick={() => setCategoriaFiltro(categoria)}
                          className="py-2 -my-2 text-xs text-stone-500 underline underline-offset-2 hover:text-stone-900"
                        >
                          Ver todos
                        </button>
                      </div>
                      <div className="-mx-4 px-4 scroll-px-4 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {produtos.map((produto) => (
                          <ProductCard
                            key={produto.id}
                            produto={produto}
                            {...propsDoCard}
                            className="w-[42%] shrink-0 snap-start"
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* Grade: sempre no computador; no celular quando há categoria escolhida ou busca */}
              <div className={`${mostrarFileiras ? 'hidden md:grid' : 'grid'} grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6`}>
                {produtosFiltrados.map((produto) => (
                  <ProductCard key={produto.id} produto={produto} {...propsDoCard} />
                ))}
              </div>
            </>
          )}
        </main>
      )}


  </>;
}
