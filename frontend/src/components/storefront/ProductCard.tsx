import type { Dispatch, SetStateAction } from 'react';
import type { Produto, VarianteProduto } from '../../services/api';
import { HeartIcon } from '../ui/HeartIcon';

interface ProductCardProps {
  produto: Produto;
  obterVarianteAtiva: (produto: Produto) => VarianteProduto | undefined;
  setSelecaoCard: Dispatch<SetStateAction<Record<number, { cor?: string; tamanho?: string }>>>;
  setProdutoModal: Dispatch<SetStateAction<Produto | null>>;
  adicionarNaSacola: (produto: Produto) => void;
  fallbackImage: string;
  formatarMoeda: (valor: number | string) => string;
  ehFavorito: (produtoId: number) => boolean;
  alternarFavorito: (produtoId: number) => void;
  /** Posição na lista, usada para escalonar a animação de entrada. */
  indice?: number;
  /** Classes extras do card (ex.: largura fixa nas fileiras deslizantes do celular). */
  className?: string;
}

/** Card da vitrine: foto, nome, preço, escolha de cor/tamanho e botão de adicionar à sacola. */
export function ProductCard({
  produto,
  obterVarianteAtiva,
  setSelecaoCard,
  setProdutoModal,
  adicionarNaSacola,
  fallbackImage,
  formatarMoeda,
  ehFavorito,
  alternarFavorito,
  indice = 0,
  className = '',
}: ProductCardProps) {
  const favorito = ehFavorito(produto.id);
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
      style={{ animationDelay: `${Math.min(indice, 8) * 50}ms` }}
      className={`group bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between transition duration-300 hover:shadow-lg md:hover:-translate-y-1 motion-safe:animate-surgir ${className}`}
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
          <button
            type="button"
            aria-pressed={favorito}
            aria-label={favorito ? `Remover ${produto.nome} dos favoritos` : `Adicionar ${produto.nome} aos favoritos`}
            onClick={(evento) => {
              evento.stopPropagation();
              alternarFavorito(produto.id);
            }}
            className={`absolute bottom-1 right-1 sm:bottom-2 sm:right-2 p-2 rounded-full bg-white/85 backdrop-blur shadow-sm transition hover:bg-white active:scale-90 ${
              favorito ? 'text-rose-600' : 'text-stone-500 hover:text-rose-600'
            }`}
          >
            <HeartIcon
              preenchido={favorito}
              // A key reinicia a animação a cada clique.
              key={favorito ? 'sim' : 'nao'}
              className={`w-4 h-4 sm:w-5 sm:h-5 ${favorito ? 'motion-safe:animate-coracao' : ''}`}
            />
          </button>
          <span className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-white/90 backdrop-blur px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-[11px] uppercase tracking-wider text-stone-700">
            {produto.categoria}
          </span>
          {varianteAtiva &&
            varianteAtiva.quantidadeEstoque > 0 &&
            varianteAtiva.quantidadeEstoque <= 3 && (
              <span className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 bg-amber-900/90 text-white px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-[11px]">
                Últimas {varianteAtiva.quantidadeEstoque} un.
              </span>
            )}
        </div>

        <div className="p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-0.5 sm:gap-2 mb-1">
            <h2
              onClick={() => setProdutoModal(produto)}
              className="text-sm sm:text-base font-medium text-stone-900 cursor-pointer hover:underline"
            >
              {produto.nome}
            </h2>
            <span className="text-sm sm:text-base font-semibold text-stone-950 whitespace-nowrap">
              {formatarMoeda(produto.precoBase)}
            </span>
          </div>
          {produto.composicaoTextil && (
            <p className="text-xs text-stone-500 mb-3">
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
                  className={`px-2.5 py-2 md:py-1 rounded text-xs border transition active:scale-95 ${
                    corSelecionada === cor
                      ? 'border-amber-800 bg-amber-800 text-white'
                      : 'border-stone-200 text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {cor}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex flex-wrap justify-between items-center gap-x-2 mb-1.5">
              <span className="text-[11px] uppercase tracking-wider text-stone-400">
                Tamanho
              </span>
              <button
                type="button"
                onClick={() => setProdutoModal(produto)}
                className="py-2 -my-2 whitespace-nowrap text-[11px] underline text-stone-500 hover:text-stone-900"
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
                    className={`w-10 h-9 rounded text-xs font-medium border transition active:scale-95 ${
                      esgotado
                        ? 'border-stone-100 bg-stone-50 text-stone-300 line-through cursor-not-allowed'
                        : selecionado
                          ? 'border-amber-800 bg-amber-800 text-white'
                          : 'border-stone-200 text-stone-800 hover:border-amber-800'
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

      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <button
          type="button"
          disabled={!varianteAtiva || varianteAtiva.quantidadeEstoque <= 0}
          onClick={() => adicionarNaSacola(produto)}
          className="w-full py-2.5 rounded-lg bg-amber-800 text-white text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-medium hover:bg-amber-900 active:scale-[0.98] disabled:bg-stone-300 disabled:active:scale-100 transition"
        >
          {!varianteAtiva || varianteAtiva.quantidadeEstoque <= 0
            ? 'Esgotado'
            : 'Adicionar à Sacola'}
        </button>
      </div>
    </article>
  );
}
