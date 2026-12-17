import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import type { Ordenacao } from '../../hooks/useStorefront';
import { tomDaCor } from '../../utils/cores';
import { HeartIcon } from '../ui/HeartIcon';

/** Altura do cabeçalho fixo, publicada pelo Header numa variável CSS. */
function alturaCabecalho() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--altura-cabecalho')) || 0;
}

export interface CatalogToolbarProps {
  categorias: string[];
  categoriaFiltro: string;
  setCategoriaFiltro: Dispatch<SetStateAction<string>>;
  contagemCategorias: Record<string, number>;
  ordenacao: Ordenacao;
  setOrdenacao: Dispatch<SetStateAction<Ordenacao>>;
  filtroTamanho: string;
  setFiltroTamanho: Dispatch<SetStateAction<string>>;
  filtroCor: string;
  setFiltroCor: Dispatch<SetStateAction<string>>;
  somenteFavoritos: boolean;
  setSomenteFavoritos: Dispatch<SetStateAction<boolean>>;
  totalFavoritos: number;
  tamanhosDisponiveis: string[];
  coresDisponiveis: string[];
  /** Quantas peças cada tamanho/cor mostraria, já considerando o outro filtro. */
  contagemTamanhos: Record<string, number>;
  contagemCores: Record<string, number>;
  totalPecas: number;
  algumFiltroAtivo: boolean;
  limparFiltros: () => void;
  carregando: boolean;
}

const ROTULOS_ORDENACAO: Record<Ordenacao, string> = {
  destaques: 'Destaques',
  'menor-preco': 'Menor preço',
  'maior-preco': 'Maior preço',
  novidades: 'Novidades',
};

/** Categorias, filtros e ordenação da vitrine, num único bloco. No celular os filtros abrem num painel inferior. */
export function CatalogToolbar(props: CatalogToolbarProps) {
  const {
    categorias, categoriaFiltro, setCategoriaFiltro, contagemCategorias,
    ordenacao, setOrdenacao, filtroTamanho, setFiltroTamanho, filtroCor, setFiltroCor,
    somenteFavoritos, setSomenteFavoritos, totalFavoritos,
    tamanhosDisponiveis, coresDisponiveis, contagemTamanhos, contagemCores,
    totalPecas, algumFiltroAtivo, limparFiltros, carregando,
  } = props;
  const [painelAberto, setPainelAberto] = useState(false);

  // Quando a barra completa sai da tela, aparece no topo uma faixa fina só com
  // as categorias e o botão de filtros (a barra em si não gruda, para não cobrir as peças).
  const barraRef = useRef<HTMLElement>(null);
  const [compacta, setCompacta] = useState(false);
  const compactaRef = useRef(false);
  useEffect(() => {
    const verificar = () => {
      const barra = barraRef.current;
      if (!barra) return;
      const agora = barra.getBoundingClientRect().bottom < alturaCabecalho();
      compactaRef.current = agora;
      setCompacta(agora);
    };
    verificar();
    window.addEventListener('scroll', verificar, { passive: true });
    window.addEventListener('resize', verificar);
    return () => {
      window.removeEventListener('scroll', verificar);
      window.removeEventListener('resize', verificar);
    };
  }, []);

  // Filtrar pela faixa com a lista rolada mostraria o meio de uma lista nova:
  // leva ao começo do resultado, logo abaixo da faixa, que continua visível.
  useEffect(() => {
    const barra = barraRef.current;
    if (!compactaRef.current || !barra) return;
    const fimDaBarra = barra.getBoundingClientRect().bottom + window.scrollY;
    window.scrollTo({ top: Math.max(0, fimDaBarra - alturaCabecalho() + 4), behavior: 'smooth' });
  }, [categoriaFiltro, filtroTamanho, filtroCor, somenteFavoritos, ordenacao]);
  const filtrosDePeca = Number(Boolean(filtroTamanho)) + Number(Boolean(filtroCor));

  const etiquetasAtivas = [
    categoriaFiltro !== 'Todas' && { rotulo: categoriaFiltro, remover: () => setCategoriaFiltro('Todas') },
    filtroTamanho && { rotulo: `Tamanho ${filtroTamanho}`, remover: () => setFiltroTamanho('') },
    filtroCor && { rotulo: filtroCor, remover: () => setFiltroCor('') },
    somenteFavoritos && { rotulo: 'Favoritos', remover: () => setSomenteFavoritos(false) },
    ordenacao !== 'destaques' && { rotulo: ROTULOS_ORDENACAO[ordenacao], remover: () => setOrdenacao('destaques') },
  ].filter((etiqueta): etiqueta is { rotulo: string; remover: () => void } => Boolean(etiqueta));

  /** Tamanhos e cores: na barra do computador ficam em linha; no painel do celular, em grade com ajuda. */
  const renderFiltros = (modo: 'barra' | 'painel') => {
    const noPainel = modo === 'painel';
    return (
      <>
        {tamanhosDisponiveis.length > 0 && (
          <FiltroGrupo titulo="Tamanho" ajuda={noPainel ? 'Peças com esse tamanho em estoque.' : undefined}>
            <div className={noPainel ? 'grid grid-cols-5 gap-2' : 'flex flex-wrap gap-2'}>
              {tamanhosDisponiveis.map((tamanho) => {
                const ativo = filtroTamanho === tamanho;
                const quantidade = contagemTamanhos[tamanho] ?? 0;
                const vazio = quantidade === 0 && !ativo;
                return (
                  <button
                    key={tamanho}
                    type="button"
                    aria-pressed={ativo}
                    disabled={vazio}
                    aria-label={`Tamanho ${tamanho}, ${quantidade} ${quantidade === 1 ? 'peça' : 'peças'}`}
                    onClick={() => setFiltroTamanho(ativo ? '' : tamanho)}
                    className={`flex flex-col items-center justify-center rounded-lg border transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:active:scale-100 ${
                      noPainel ? 'h-14' : 'min-w-11 h-11 px-2'
                    } ${
                      ativo
                        ? 'border-amber-800 bg-amber-800 text-white shadow-sm'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-amber-700 hover:text-amber-900'
                    }`}
                  >
                    <span className="text-xs font-semibold leading-none">{tamanho}</span>
                    <span className={`mt-1 text-[10px] leading-none ${ativo ? 'text-white/80' : 'text-stone-400'}`}>
                      {quantidade}
                    </span>
                  </button>
                );
              })}
            </div>
          </FiltroGrupo>
        )}
        {coresDisponiveis.length > 0 && (
          <FiltroGrupo titulo="Cor" ajuda={noPainel ? 'Mostra só as peças que têm essa cor em estoque.' : undefined}>
            <SeletorCor
              cores={coresDisponiveis}
              contagem={contagemCores}
              filtroCor={filtroCor}
              setFiltroCor={setFiltroCor}
              larguraTotal={noPainel}
            />
          </FiltroGrupo>
        )}
      </>
    );
  };

  return (
    <>
    <section
      ref={barraRef}
      aria-label="Categorias e filtros"
      className="mb-8 rounded-2xl border border-stone-200 bg-white shadow-sm"
    >
      {/* Categorias: uma linha só, que desliza no celular */}
      <div className="flex gap-2 overflow-x-auto px-4 sm:px-5 pt-4 pb-3 border-b border-stone-100 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categorias.map((categoria) => {
          const ativa = categoriaFiltro === categoria;
          return (
            <button
              key={categoria}
              type="button"
              aria-pressed={ativa}
              onClick={() => setCategoriaFiltro(categoria)}
              className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-full text-xs uppercase tracking-wider transition active:scale-95 ${
                ativa
                  ? 'bg-amber-800 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-600 hover:bg-amber-50 hover:text-amber-900'
              }`}
            >
              {categoria}
              <span
                className={`rounded-full px-1.5 text-[10px] font-semibold ${
                  ativa ? 'bg-white/20 text-white' : 'bg-white text-stone-500'
                }`}
              >
                {contagemCategorias[categoria] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Computador: tamanhos e cores à mostra */}
      <div className="hidden md:flex flex-wrap items-end gap-x-8 gap-y-3 px-5 py-4">
        {renderFiltros('barra')}
        <div className="ml-auto flex items-center gap-2">
          <BotaoFavoritos ativo={somenteFavoritos} total={totalFavoritos} alternar={() => setSomenteFavoritos((atual) => !atual)} />
          <SeletorOrdenacao ordenacao={ordenacao} setOrdenacao={setOrdenacao} />
        </div>
      </div>

      {/* Celular: uma linha com Filtros, ordenação e favoritos */}
      <div className="flex md:hidden items-center gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setPainelAberto(true)}
          className={`flex items-center gap-2 h-10 px-4 rounded-full border text-xs font-medium transition active:scale-95 ${
            filtrosDePeca > 0 ? 'border-amber-800 bg-amber-50 text-amber-900' : 'border-stone-200 text-stone-700'
          }`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          Filtros
          {filtrosDePeca > 0 && (
            <span className="rounded-full bg-amber-800 text-white px-1.5 text-[10px]">{filtrosDePeca}</span>
          )}
        </button>
        <div className="flex-1 min-w-0">
          <SeletorOrdenacao ordenacao={ordenacao} setOrdenacao={setOrdenacao} larguraTotal />
        </div>
        <BotaoFavoritos ativo={somenteFavoritos} total={totalFavoritos} alternar={() => setSomenteFavoritos((atual) => !atual)} compacto />
      </div>

      {/* Resultado e filtros ativos */}
      {algumFiltroAtivo && !carregando && (
        <div className="flex items-center gap-2 overflow-x-auto px-4 sm:px-5 py-3 border-t border-stone-100 bg-stone-50/70 rounded-b-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
          <span className="text-xs font-medium text-stone-700">
            {totalPecas} {totalPecas === 1 ? 'peça' : 'peças'}
          </span>
          {etiquetasAtivas.map((etiqueta) => (
            <button
              key={etiqueta.rotulo}
              type="button"
              onClick={etiqueta.remover}
              aria-label={`Remover filtro ${etiqueta.rotulo}`}
              className="flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 pl-3 pr-2 py-1 text-xs hover:bg-amber-200 transition motion-safe:animate-aparecer"
            >
              {etiqueta.rotulo}
              <span aria-hidden="true" className="text-sm leading-none">×</span>
            </button>
          ))}
          <button
            type="button"
            onClick={limparFiltros}
            className="text-xs text-stone-500 underline underline-offset-2 hover:text-stone-900"
          >
            Limpar tudo
          </button>
        </div>
      )}

      {painelAberto && (
        <PainelFiltros
          fechar={() => setPainelAberto(false)}
          totalPecas={totalPecas}
          limpar={() => {
            setFiltroTamanho('');
            setFiltroCor('');
          }}
          temFiltro={filtrosDePeca > 0}
        >
          {renderFiltros('painel')}
        </PainelFiltros>
      )}
    </section>

    {compacta && (
      <div className="fixed inset-x-0 top-[var(--altura-cabecalho,4rem)] z-20 pointer-events-none motion-safe:animate-aparecer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-2">
          <div
            role="region"
            aria-label="Categorias e filtros (atalho)"
            className="pointer-events-auto flex flex-col md:flex-row md:items-center gap-1.5 p-1.5 rounded-2xl md:rounded-full border border-stone-200/80 bg-white/90 backdrop-blur shadow-sm"
          >
            <div className="flex flex-1 min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categorias.map((categoria) => {
                const ativa = categoriaFiltro === categoria;
                return (
                  <button
                    key={categoria}
                    type="button"
                    aria-pressed={ativa}
                    onClick={() => setCategoriaFiltro(categoria)}
                    className={`shrink-0 h-8 px-3 rounded-full text-[11px] uppercase tracking-wider transition ${
                      ativa ? 'bg-amber-800 text-white' : 'text-stone-600 hover:bg-amber-50 hover:text-amber-900'
                    }`}
                  >
                    {categoria}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 md:shrink-0">
              {/* Computador: tamanhos e cor direto na faixa */}
              {tamanhosDisponiveis.length > 0 && (
                <div className="hidden md:flex items-center gap-1 pl-2 border-l border-stone-200" aria-label="Tamanho" role="group">
                  {tamanhosDisponiveis.map((tamanho) => {
                    const ativo = filtroTamanho === tamanho;
                    const vazio = (contagemTamanhos[tamanho] ?? 0) === 0 && !ativo;
                    return (
                      <button
                        key={tamanho}
                        type="button"
                        aria-pressed={ativo}
                        disabled={vazio}
                        title={`Tamanho ${tamanho}`}
                        onClick={() => setFiltroTamanho(ativo ? '' : tamanho)}
                        className={`min-w-8 h-8 px-2 rounded-full border text-[11px] font-medium transition disabled:opacity-30 disabled:cursor-not-allowed ${
                          ativo ? 'border-amber-800 bg-amber-800 text-white' : 'border-stone-200 bg-white text-stone-700 hover:border-amber-700'
                        }`}
                      >
                        {tamanho}
                      </button>
                    );
                  })}
                </div>
              )}
              {coresDisponiveis.length > 0 && (
                <div className="hidden md:block">
                  <SeletorCor
                    cores={coresDisponiveis}
                    contagem={contagemCores}
                    filtroCor={filtroCor}
                    setFiltroCor={setFiltroCor}
                    larguraTotal={false}
                    pequeno
                  />
                </div>
              )}

              {/* Celular: tamanho e cor ficam na janela de filtros */}
              <button
                type="button"
                onClick={() => setPainelAberto(true)}
                className={`md:hidden shrink-0 flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs transition ${
                  filtrosDePeca > 0 ? 'border-amber-800 bg-amber-50 text-amber-900' : 'border-stone-200 bg-white text-stone-700'
                }`}
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" className="w-3.5 h-3.5">
                  <path d="M3 5h14M6 10h8M8.5 15h3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                Filtros
                {filtrosDePeca > 0 && (
                  <span className="rounded-full bg-amber-800 text-white px-1.5 text-[10px]">{filtrosDePeca}</span>
                )}
              </button>

              <div className="flex-1 md:flex-none min-w-0">
                <SeletorOrdenacao ordenacao={ordenacao} setOrdenacao={setOrdenacao} larguraTotal pequeno />
              </div>
              <BotaoFavoritos
                ativo={somenteFavoritos}
                total={totalFavoritos}
                alternar={() => setSomenteFavoritos((atual) => !atual)}
                compacto
                pequeno
              />
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}

function FiltroGrupo({ titulo, ajuda, children }: { titulo: string; ajuda?: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider font-medium text-stone-500">{titulo}</p>
      {ajuda && <p className="mt-0.5 text-xs text-stone-400">{ajuda}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

/**
 * Filtro de cor em lista: cabe qualquer quantidade de cores sem tomar conta do painel.
 * Abre a lista nativa do aparelho; a bolinha ao lado mostra a cor escolhida.
 */
function SeletorCor({
  cores,
  contagem,
  filtroCor,
  setFiltroCor,
  larguraTotal,
  pequeno = false,
}: {
  cores: string[];
  contagem: Record<string, number>;
  filtroCor: string;
  setFiltroCor: Dispatch<SetStateAction<string>>;
  larguraTotal: boolean;
  pequeno?: boolean;
}) {
  const tom = filtroCor ? tomDaCor(filtroCor) : null;
  return (
    <label className={`relative flex items-center ${larguraTotal ? 'w-full' : pequeno ? 'w-44' : 'w-56'}`}>
      <span className="sr-only">Filtrar por cor</span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full border border-black/10 shadow-inner ${pequeno ? 'left-2.5 w-4 h-4' : 'left-3 w-5 h-5'}`}
        style={{
          background: filtroCor
            ? tom ?? 'linear-gradient(135deg, #e7e5e4, #a8a29e)'
            : 'conic-gradient(#c0392b, #e5c33c, #3f7d4e, #2c5aa0, #6b4c9a, #c0392b)',
        }}
      />
      <select
        aria-label="Filtrar por cor"
        value={filtroCor}
        onChange={(e) => setFiltroCor(e.target.value)}
        className={`w-full appearance-none rounded-full border bg-white ${pequeno ? 'h-8 pl-8 pr-7 text-xs' : 'h-11 pl-11 pr-9 text-sm'} transition focus:outline-none focus:ring-2 focus:ring-amber-700/30 ${
          filtroCor ? 'border-amber-800 text-amber-900 font-medium' : 'border-stone-200 text-stone-700 hover:border-amber-700'
        }`}
      >
        <option value="">Todas as cores</option>
        {cores.map((cor) => {
          const quantidade = contagem[cor] ?? 0;
          return (
            <option key={cor} value={cor} disabled={quantidade === 0 && cor !== filtroCor}>
              {cor} ({quantidade} {quantidade === 1 ? 'peça' : 'peças'})
            </option>
          );
        })}
      </select>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute right-3 w-4 h-4 text-stone-500" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </label>
  );
}

function SeletorOrdenacao({
  ordenacao,
  setOrdenacao,
  larguraTotal = false,
  pequeno = false,
}: {
  ordenacao: Ordenacao;
  setOrdenacao: Dispatch<SetStateAction<Ordenacao>>;
  larguraTotal?: boolean;
  pequeno?: boolean;
}) {
  return (
    <label className={`relative flex items-center ${larguraTotal ? 'w-full' : ''}`}>
      <span className="sr-only">Ordenar peças</span>
      <select
        aria-label="Ordenar peças"
        value={ordenacao}
        onChange={(e) => setOrdenacao(e.target.value as Ordenacao)}
        className={`appearance-none ${pequeno ? 'h-8 pl-8 pr-7' : 'h-10 pl-9 pr-9'} rounded-full border text-xs bg-white transition focus:outline-none focus:ring-2 focus:ring-amber-700/30 ${
          larguraTotal ? 'w-full' : ''
        } ${ordenacao !== 'destaques' ? 'border-amber-800 text-amber-900 font-medium' : 'border-stone-200 text-stone-700 hover:border-amber-700'}`}
      >
        {(Object.keys(ROTULOS_ORDENACAO) as Ordenacao[]).map((opcao) => (
          <option key={opcao} value={opcao}>
            {ROTULOS_ORDENACAO[opcao]}
          </option>
        ))}
      </select>
      {/* Ícone de ordenar (setas para cima e para baixo) */}
      <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute left-3.5 w-4 h-4 text-stone-500" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="pointer-events-none absolute right-3 w-4 h-4 text-stone-500" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </label>
  );
}

function BotaoFavoritos({
  ativo,
  total,
  alternar,
  compacto = false,
  pequeno = false,
}: {
  ativo: boolean;
  total: number;
  alternar: () => void;
  compacto?: boolean;
  pequeno?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={`Mostrar só favoritos (${total})`}
      onClick={alternar}
      className={`shrink-0 flex items-center gap-1.5 ${pequeno ? 'h-8' : 'h-10'} ${compacto ? 'px-3' : 'px-4'} rounded-full border text-xs transition active:scale-95 ${
        ativo
          ? 'border-rose-600 bg-rose-50 text-rose-700 font-medium'
          : 'border-stone-200 bg-white text-stone-700 hover:border-rose-400 hover:text-rose-700'
      }`}
    >
      <HeartIcon preenchido={ativo} className="w-4 h-4" />
      {compacto ? total : `Favoritos (${total})`}
    </button>
  );
}

function PainelFiltros({
  fechar,
  totalPecas,
  limpar,
  temFiltro,
  children,
}: {
  fechar: () => void;
  totalPecas: number;
  limpar: () => void;
  temFiltro: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') fechar();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [fechar]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end md:hidden motion-safe:animate-aparecer"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) fechar();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Filtros"
        className="w-full max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-white px-5 pt-3 pb-5 shadow-2xl motion-safe:animate-subir"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-stone-200" aria-hidden="true" />
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-medium">Filtros</h2>
          <button type="button" onClick={fechar} aria-label="Fechar filtros" className="p-3 -m-3 text-stone-400 hover:text-stone-900 text-lg font-bold">
            ×
          </button>
        </div>
        <div className="space-y-5">{children}</div>
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={limpar}
            disabled={!temFiltro}
            className="flex-1 h-11 rounded-full border border-stone-300 text-xs uppercase tracking-wider text-stone-700 disabled:opacity-40"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={fechar}
            className="flex-[2] h-11 rounded-full bg-amber-800 text-white text-xs uppercase tracking-wider font-medium active:scale-[0.98] transition"
          >
            Ver {totalPecas} {totalPecas === 1 ? 'peça' : 'peças'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
