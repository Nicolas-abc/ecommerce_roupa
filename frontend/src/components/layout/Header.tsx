import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import type { AbaAtiva, ItemSacola } from '../../types/app';

interface HeaderProps {
  abaAtiva: AbaAtiva;
  setAbaAtiva: Dispatch<SetStateAction<AbaAtiva>>;
  adminLogado: boolean;
  setAcompanhamentoAberto: (aberto: boolean) => void;
  setSacolaAberta: Dispatch<SetStateAction<boolean>>;
  sacola: ItemSacola[];
}

/** Cabeçalho inteligente: vitrine pública ou sessão do lojista. */
export function Header({ abaAtiva, setAbaAtiva, adminLogado, setAcompanhamentoAberto, setSacolaAberta, sacola }: HeaderProps) {
  const totalItensSacola = sacola.reduce((total, item) => total + item.quantidade, 0);

  // Publica a altura do cabeçalho (muda entre celular e computador) para o que
  // gruda logo abaixo dele, como a barra de filtros da vitrine.
  const cabecalhoRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const cabecalho = cabecalhoRef.current;
    if (!cabecalho) return;
    const publicar = () =>
      document.documentElement.style.setProperty('--altura-cabecalho', `${cabecalho.offsetHeight}px`);
    publicar();
    const observador = new ResizeObserver(publicar);
    observador.observe(cabecalho);
    return () => observador.disconnect();
  }, []);

  return (
    <header ref={cabecalhoRef} className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 md:py-0 md:h-16 flex flex-wrap md:flex-nowrap items-center justify-between gap-y-2">
        <div className="flex items-center gap-8">
          <button
            onClick={() => {
              if (!adminLogado) window.history.pushState({}, '', '/');
              setAbaAtiva('vitrine');
            }}
            className="text-lg md:text-xl whitespace-nowrap tracking-[0.22em] font-semibold uppercase text-stone-950"
          >
            ATELIER MODA
          </button>
          <nav className="hidden md:flex items-center gap-6 text-sm">
            <button
              onClick={() => {
                if (!adminLogado) window.history.pushState({}, '', '/');
                setAbaAtiva('vitrine');
              }}
              className={`pb-1 border-b-2 transition ${
                abaAtiva === 'vitrine'
                  ? 'border-stone-900 font-medium text-stone-950'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              Coleção
            </button>
            <button
              onClick={() => {
                if (!adminLogado) window.history.pushState({}, '', '/');
                setAbaAtiva('trocas');
              }}
              className={`pb-1 border-b-2 transition ${
                abaAtiva === 'trocas'
                  ? 'border-stone-900 font-medium text-stone-950'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              Trocas & Devoluções (7 Dias)
            </button>
            <button
              type="button"
              onClick={() => setAcompanhamentoAberto(true)}
              className="pb-1 border-b-2 border-transparent text-stone-500 hover:text-stone-900 transition"
            >
              Acompanhar pedido
            </button>

            {adminLogado && (
              <button
                onClick={() => {
                  window.history.pushState({}, '', '/admin');
                  setAbaAtiva('admin');
                }}
                className={`pb-1 border-b-2 transition ${
                  abaAtiva === 'admin'
                    ? 'border-amber-700 font-semibold text-amber-800'
                    : 'border-transparent text-amber-700 hover:text-amber-900'
                }`}
              >
                ← Voltar ao Painel Lojista
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSacolaAberta(true)}
            className="px-4 py-2 rounded-full bg-stone-900 text-white text-xs uppercase tracking-wider font-medium hover:bg-stone-800 active:scale-95 transition"
          >
            Sacola (
            <span
              // A key muda junto com a quantidade e reinicia o "pulo" a cada peça adicionada.
              key={totalItensSacola}
              className={`inline-block ${totalItensSacola > 0 ? 'motion-safe:animate-pulo' : ''}`}
            >
              {totalItensSacola}
            </span>
            )
          </button>
        </div>

        <div className="flex md:hidden w-full gap-2 text-xs">
          <button
            onClick={() => setAbaAtiva('vitrine')}
            className="flex-1 px-2.5 py-2 rounded bg-stone-100"
          >
            Loja
          </button>
          <button
            onClick={() => setAbaAtiva('trocas')}
            className="flex-1 px-2.5 py-2 rounded bg-stone-100"
          >
            Trocas
          </button>
          <button
            type="button"
            onClick={() => setAcompanhamentoAberto(true)}
            className="flex-1 px-2.5 py-2 rounded bg-stone-100"
          >
            Pedido
          </button>
          {adminLogado && (
            <button
              onClick={() => setAbaAtiva('admin')}
              className="flex-1 px-2.5 py-2 rounded bg-amber-100 text-amber-900 font-medium"
            >
              Painel
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
