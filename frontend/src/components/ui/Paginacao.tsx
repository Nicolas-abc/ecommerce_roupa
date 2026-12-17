import { paginasVisiveis } from '../../hooks/usePaginacao';

interface PaginacaoProps {
  pagina: number;
  totalPaginas: number;
  inicio: number;
  fim: number;
  totalItens: number;
  rotulo: string;
  onMudar: (pagina: number) => void;
}

export function Paginacao({ pagina, totalPaginas, inicio, fim, totalItens, rotulo, onMudar }: PaginacaoProps) {
  if (totalItens === 0) return null;
  const botao = 'min-w-9 h-9 px-2 rounded-lg border text-xs transition';

  return (
    <nav
      aria-label={`Paginação de ${rotulo}`}
      className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-stone-200 pt-4"
    >
      <p className="text-xs text-stone-500">
        Mostrando {inicio + 1}–{fim} de {totalItens} {rotulo}
      </p>
      {totalPaginas > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMudar(pagina - 1)}
            disabled={pagina === 1}
            className={`${botao} border-stone-200 hover:border-amber-800 disabled:opacity-40 disabled:hover:border-stone-200`}
            aria-label="Página anterior"
          >
            ‹
          </button>
          {paginasVisiveis(pagina, totalPaginas).map((p, i) =>
            p === '…' ? (
              <span key={`r${i}`} className="px-1 text-xs text-stone-400">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onMudar(p)}
                aria-current={p === pagina ? 'page' : undefined}
                className={`${botao} ${
                  p === pagina
                    ? 'border-amber-800 bg-amber-800 text-white'
                    : 'border-stone-200 text-stone-700 hover:border-amber-800'
                }`}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => onMudar(pagina + 1)}
            disabled={pagina === totalPaginas}
            className={`${botao} border-stone-200 hover:border-amber-800 disabled:opacity-40 disabled:hover:border-stone-200`}
            aria-label="Próxima página"
          >
            ›
          </button>
        </div>
      )}
    </nav>
  );
}
