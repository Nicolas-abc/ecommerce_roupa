import type { Dispatch, SetStateAction } from 'react';
import type { Produto, VarianteProduto } from '../services/api';
import { ProductCard } from '../components/storefront/ProductCard';
import { CatalogToolbar } from '../components/storefront/CatalogToolbar';
import type { Ordenacao } from '../hooks/useStorefront';

interface StorefrontPageProps {
  abaAtiva: 'vitrine' | 'trocas' | 'admin';
  busca: string;
  setBusca: Dispatch<SetStateAction<string>>;
  categorias: string[];
  contagemCategorias: Record<string, number>;
  contagemTamanhos: Record<string, number>;
  contagemCores: Record<string, number>;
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
  ordenacao: Ordenacao;
  setOrdenacao: Dispatch<SetStateAction<Ordenacao>>;
  filtroTamanho: string;
  setFiltroTamanho: Dispatch<SetStateAction<string>>;
  filtroCor: string;
  setFiltroCor: Dispatch<SetStateAction<string>>;
  somenteFavoritos: boolean;
  setSomenteFavoritos: Dispatch<SetStateAction<boolean>>;
  tamanhosDisponiveis: string[];
  coresDisponiveis: string[];
  filtrosExtrasAtivos: boolean;
  limparFiltros: () => void;
  favoritos: number[];
  ehFavorito: (produtoId: number) => boolean;
  alternarFavorito: (produtoId: number) => void;
}


export function StorefrontPage(props: StorefrontPageProps) {
  const {
    abaAtiva,
    busca,
    setBusca,
    categorias,
    contagemCategorias,
    contagemTamanhos,
    contagemCores,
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
    ordenacao,
    setOrdenacao,
    filtroTamanho,
    setFiltroTamanho,
    filtroCor,
    setFiltroCor,
    somenteFavoritos,
    setSomenteFavoritos,
    tamanhosDisponiveis,
    coresDisponiveis,
    filtrosExtrasAtivos,
    limparFiltros,
    favoritos,
    ehFavorito,
    alternarFavorito,
  } = props;

  const propsDoCard = {
    obterVarianteAtiva, setSelecaoCard, setProdutoModal, adicionarNaSacola, fallbackImage, formatarMoeda,
    ehFavorito, alternarFavorito,
  };
  const algumFiltroAtivo = categoriaFiltro !== 'Todas' || Boolean(busca.trim()) || filtrosExtrasAtivos;
  // No celular, a vitrine completa (sem filtro, busca nem ordenação) vira fileiras deslizantes por categoria.
  const mostrarFileiras = !algumFiltroAtivo;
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

          <CatalogToolbar
            categorias={categorias}
            categoriaFiltro={categoriaFiltro}
            setCategoriaFiltro={setCategoriaFiltro}
            contagemCategorias={contagemCategorias}
            ordenacao={ordenacao}
            setOrdenacao={setOrdenacao}
            filtroTamanho={filtroTamanho}
            setFiltroTamanho={setFiltroTamanho}
            filtroCor={filtroCor}
            setFiltroCor={setFiltroCor}
            somenteFavoritos={somenteFavoritos}
            setSomenteFavoritos={setSomenteFavoritos}
            totalFavoritos={favoritos.length}
            tamanhosDisponiveis={tamanhosDisponiveis}
            coresDisponiveis={coresDisponiveis}
            contagemTamanhos={contagemTamanhos}
            contagemCores={contagemCores}
            totalPecas={produtosFiltrados.length}
            algumFiltroAtivo={algumFiltroAtivo}
            limparFiltros={limparFiltros}
            carregando={carregando}
          />

          {carregando ? (
            <p className="text-stone-500 text-sm">Carregando coleção...</p>
          ) : produtosFiltrados.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-12 text-center motion-safe:animate-aparecer">
              {somenteFavoritos && favoritos.length === 0 ? (
                <p className="text-stone-600">
                  Você ainda não tem favoritos. Toque no coração de uma peça para guardá-la aqui.
                </p>
              ) : (
                <p className="text-stone-600">
                  {algumFiltroAtivo
                    ? 'Nenhuma peça corresponde aos filtros escolhidos.'
                    : 'Nenhuma peça encontrada no catálogo no momento.'}
                </p>
              )}
              {algumFiltroAtivo && (
                <button
                  type="button"
                  onClick={limparFiltros}
                  className="mt-4 px-5 py-2.5 rounded-full bg-amber-800 text-white text-xs uppercase tracking-wider hover:bg-amber-900 active:scale-95 transition"
                >
                  Ver todas as peças
                </button>
              )}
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
                          className="py-2 -my-2 text-xs font-medium text-amber-800 hover:text-amber-950"
                        >
                          Ver todos →
                        </button>
                      </div>
                      <div className="-mx-4 px-4 scroll-px-4 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {produtos.map((produto, indice) => (
                          <ProductCard
                            key={produto.id}
                            produto={produto}
                            indice={indice}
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
                {produtosFiltrados.map((produto, indice) => (
                  <ProductCard key={produto.id} produto={produto} indice={indice} {...propsDoCard} />
                ))}
              </div>
            </>
          )}
        </main>
      )}


  </>;
}
