import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import type { Ordenacao } from '../../hooks/useStorefront';
import { tomDaCor } from '../../utils/cores';
import { HeartIcon } from '../ui/HeartIcon';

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
    tamanhosDisponiveis, coresDisponiveis, totalPecas, algumFiltroAtivo, limparFiltros, carregando,
  } = props;
  const [painelAberto, setPainelAberto] = useState(false);
  const filtrosDePeca = Number(Boolean(filtroTamanho)) + Number(Boolean(filtroCor));

  const etiquetasAtivas = [
    categoriaFiltro !== 'Todas' && { rotulo: categoriaFiltro, remover: () => setCategoriaFiltro('Todas') },
    filtroTamanho && { rotulo: `Tamanho ${filtroTamanho}`, remover: () => setFiltroTamanho('') },
    filtroCor && { rotulo: filtroCor, remover: () => setFiltroCor('') },
    somenteFavoritos && { rotulo: 'Favoritos', remover: () => setSomenteFavoritos(false) },
    ordenacao !== 'destaques' && { rotulo: ROTULOS_ORDENACAO[ordenacao], remover: () => setOrdenacao('destaques') },
  ].filter((etiqueta): etiqueta is { rotulo: string; remover: () => void } => Boolean(etiqueta));

  const filtrosDeTamanhoECor = (
    <>
      {tamanhosDisponiveis.length > 0 && (
        <FiltroGrupo titulo="Tamanho">
          {tamanhosDisponiveis.map((tamanho) => {
            const ativo = filtroTamanho === tamanho;
            return (
              <button
                key={tamanho}
                type="button"
                aria-pressed={ativo}
                onClick={() => setFiltroTamanho(ativo ? '' : tamanho)}
                className={`min-w-10 h-9 px-2.5 rounded-lg text-xs font-medium border transition active:scale-95 ${
                  ativo
                    ? 'border-amber-800 bg-amber-800 text-white shadow-sm'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-amber-700 hover:text-amber-900'
                }`}
              >
                {tamanho}
              </button>
            );
          })}
        </FiltroGrupo>
      )}
      {coresDisponiveis.length > 0 && (
        <FiltroGrupo titulo="Cor">
          {coresDisponiveis.map((cor) => {
            const ativo = filtroCor === cor;
            const tom = tomDaCor(cor);
            return (
              <button
                key={cor}
                type="button"
                aria-pressed={ativo}
                aria-label={`Cor ${cor}`}
                title={cor}
                onClick={() => setFiltroCor(ativo ? '' : cor)}
                className={`group/cor flex items-center gap-1.5 h-9 pl-1.5 pr-2.5 rounded-full border text-xs transition active:scale-95 ${
                  ativo
                    ? 'border-amber-800 bg-amber-50 text-amber-900 font-medium ring-1 ring-amber-800'
                    : 'border-stone-200 bg-white text-stone-700 hover:border-amber-700'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-6 h-6 rounded-full border border-black/10 shadow-inner flex items-center justify-center text-[10px] font-semibold text-stone-600"
                  style={{ background: tom ?? 'linear-gradient(135deg, #e7e5e4, #a8a29e)' }}
                >
                  {tom ? '' : cor.charAt(0).toUpperCase()}
                </span>
                {cor}
              </button>
            );
          })}
        </FiltroGrupo>
      )}
    </>
  );

  return (
    <section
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
        {filtrosDeTamanhoECor}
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
          {filtrosDeTamanhoECor}
        </PainelFiltros>
      )}
    </section>
  );
}

function FiltroGrupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-[11px] uppercase tracking-wider font-medium text-stone-500">{titulo}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function SeletorOrdenacao({
  ordenacao,
  setOrdenacao,
  larguraTotal = false,
}: {
  ordenacao: Ordenacao;
  setOrdenacao: Dispatch<SetStateAction<Ordenacao>>;
  larguraTotal?: boolean;
}) {
  return (
    <label className={`relative flex items-center ${larguraTotal ? 'w-full' : ''}`}>
      <span className="sr-only">Ordenar peças</span>
      <select
        aria-label="Ordenar peças"
        value={ordenacao}
        onChange={(e) => setOrdenacao(e.target.value as Ordenacao)}
        className={`appearance-none h-10 pl-9 pr-9 rounded-full border text-xs bg-white transition focus:outline-none focus:ring-2 focus:ring-amber-700/30 ${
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
}: {
  ativo: boolean;
  total: number;
  alternar: () => void;
  compacto?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={`Mostrar só favoritos (${total})`}
      onClick={alternar}
      className={`flex items-center gap-1.5 h-10 ${compacto ? 'px-3' : 'px-4'} rounded-full border text-xs transition active:scale-95 ${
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

  return (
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
    </div>
  );
}
