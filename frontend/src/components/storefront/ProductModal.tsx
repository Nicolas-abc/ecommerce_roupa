import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Produto } from '../../services/api';
import type { StorefrontState } from '../../types/storefront';
import { FALLBACK_IMG, formatarMoeda } from '../../utils/display';
import { HeartIcon } from '../ui/HeartIcon';

type ProductModalProps = Pick<
  StorefrontState,
  | 'produtoModal'
  | 'setProdutoModal'
  | 'obterVarianteAtiva'
  | 'adicionarNaSacola'
  | 'setSelecaoCard'
  | 'ehFavorito'
  | 'alternarFavorito'
>;

/** Detalhes da peça: galeria com zoom, escolha de cor e tamanho, favorito e guia de medidas. */
export function ProductModal({ produtoModal, ...resto }: ProductModalProps) {
  if (!produtoModal) return null;
  // A key zera a foto escolhida e o zoom sempre que outra peça é aberta.
  return <DetalheProduto key={produtoModal.id} produto={produtoModal} {...resto} />;
}

type DetalheProdutoProps = Omit<ProductModalProps, 'produtoModal'> & { produto: Produto };

function DetalheProduto({
  produto,
  setProdutoModal,
  obterVarianteAtiva,
  adicionarNaSacola,
  setSelecaoCard,
  ehFavorito,
  alternarFavorito,
}: DetalheProdutoProps) {
  const [fotoEscolhida, setFotoEscolhida] = useState<string | null>(null);
  const fechar = () => setProdutoModal(null);

  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') setProdutoModal(null);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [setProdutoModal]);

  const varianteAtiva = obterVarianteAtiva(produto);
  const cores = Array.from(new Set(produto.variantes.map((variante) => variante.cor)));
  const corSelecionada = varianteAtiva?.cor || cores[0];
  const tamanhosDaCor = produto.variantes.filter((variante) => variante.cor === corSelecionada);
  const esgotado = !varianteAtiva || varianteAtiva.quantidadeEstoque <= 0;
  const favorito = ehFavorito(produto.id);

  // Galeria: a foto geral da peça e a primeira foto de cada cor que tiver uma.
  const fotos: Array<{ url: string; cor?: string }> = [];
  if (produto.imagemUrl) fotos.push({ url: produto.imagemUrl });
  for (const cor of cores) {
    const url = produto.variantes.find((variante) => variante.cor === cor && variante.imagemUrl)?.imagemUrl;
    if (url && !fotos.some((foto) => foto.url === url)) fotos.push({ url, cor });
  }
  const fotoExibida = fotoEscolhida || varianteAtiva?.imagemUrl || produto.imagemUrl || FALLBACK_IMG;

  const escolherCor = (cor: string) => {
    setFotoEscolhida(null);
    setSelecaoCard((anterior) => ({ ...anterior, [produto.id]: { cor, tamanho: undefined } }));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto motion-safe:animate-aparecer"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) fechar();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={produto.nome}
        className="bg-white rounded-2xl max-w-3xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto grid grid-cols-1 md:grid-cols-2 shadow-xl motion-safe:animate-abrir-modal"
      >
        <div className="bg-stone-100 flex flex-col">
          <ImagemComZoom src={fotoExibida} alt={produto.nome} />
          {fotos.length > 1 && (
            <div className="flex gap-2 p-3 overflow-x-auto" aria-label="Fotos da peça">
              {fotos.map((foto) => {
                const ativa = foto.url === fotoExibida;
                return (
                  <button
                    key={foto.url}
                    type="button"
                    aria-label={foto.cor ? `Ver foto na cor ${foto.cor}` : 'Ver foto principal'}
                    aria-pressed={ativa}
                    onClick={() => (foto.cor ? escolherCor(foto.cor) : setFotoEscolhida(foto.url))}
                    className={`shrink-0 w-14 h-16 rounded-md overflow-hidden border-2 transition active:scale-95 ${
                      ativa ? 'border-amber-800' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={foto.url}
                      alt=""
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start gap-3">
              <span className="text-[11px] uppercase tracking-wider text-stone-400">{produto.categoria}</span>
              <div className="flex items-center gap-3 -mt-2">
                <button
                  type="button"
                  aria-pressed={favorito}
                  aria-label={favorito ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                  onClick={() => alternarFavorito(produto.id)}
                  className={`p-2 rounded-full transition active:scale-90 ${
                    favorito ? 'text-rose-600' : 'text-stone-400 hover:text-rose-600'
                  }`}
                >
                  <HeartIcon
                    preenchido={favorito}
                    key={favorito ? 'sim' : 'nao'}
                    className={`w-5 h-5 ${favorito ? 'motion-safe:animate-coracao' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  aria-label="Fechar detalhes"
                  onClick={fechar}
                  className="p-3 -m-3 text-stone-400 hover:text-stone-900 text-lg font-bold"
                >
                  ×
                </button>
              </div>
            </div>
            <h2 className="text-xl font-medium mt-1">{produto.nome}</h2>
            <p className="text-lg font-semibold mt-1">{formatarMoeda(produto.precoBase)}</p>
            {produto.composicaoTextil && (
              <p className="text-xs text-stone-500 mt-1">{produto.composicaoTextil}</p>
            )}
            {produto.descricao && (
              <p className="text-xs text-stone-600 mt-3 leading-relaxed">{produto.descricao}</p>
            )}

            <div className="mt-4">
              <span className="block text-[11px] uppercase tracking-wider text-stone-400 mb-1.5">
                Cor: <strong className="text-stone-700">{corSelecionada}</strong>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {cores.map((cor) => (
                  <button
                    key={cor}
                    type="button"
                    onClick={() => escolherCor(cor)}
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

            <div className="mt-3">
              <span className="block text-[11px] uppercase tracking-wider text-stone-400 mb-1.5">Tamanho</span>
              <div className="flex flex-wrap gap-1.5">
                {tamanhosDaCor.map((variante) => {
                  const semEstoque = variante.quantidadeEstoque <= 0;
                  const selecionado = varianteAtiva?.id === variante.id;
                  return (
                    <button
                      key={variante.id}
                      type="button"
                      disabled={semEstoque}
                      onClick={() =>
                        setSelecaoCard((anterior) => ({
                          ...anterior,
                          [produto.id]: { cor: corSelecionada, tamanho: variante.tamanho },
                        }))
                      }
                      className={`min-w-10 h-9 px-2 rounded text-xs font-medium border transition active:scale-95 ${
                        semEstoque
                          ? 'border-stone-100 bg-stone-50 text-stone-300 line-through cursor-not-allowed'
                          : selecionado
                            ? 'border-amber-800 bg-amber-800 text-white'
                            : 'border-stone-200 text-stone-800 hover:border-amber-800'
                      }`}
                    >
                      {variante.tamanho}
                    </button>
                  );
                })}
              </div>
              {varianteAtiva && varianteAtiva.quantidadeEstoque > 0 && varianteAtiva.quantidadeEstoque <= 3 && (
                <p className="mt-2 text-xs text-amber-800">Últimas {varianteAtiva.quantidadeEstoque} unidades.</p>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-stone-200">
              <p className="text-xs uppercase tracking-wider font-medium text-stone-700 mb-2">
                Guia de Medidas (cm)
              </p>
              <table className="w-full text-[11px] text-left border border-stone-200">
                <thead className="bg-stone-50 text-stone-600">
                  <tr>
                    <th className="p-1.5 border-b">Tam</th>
                    <th className="p-1.5 border-b">Busto/Tórax</th>
                    <th className="p-1.5 border-b">Cintura</th>
                    <th className="p-1.5 border-b">Quadril</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  <tr>
                    <td className="p-1.5 font-medium">P</td>
                    <td className="p-1.5">88 - 92</td>
                    <td className="p-1.5">70 - 74</td>
                    <td className="p-1.5">96 - 100</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 font-medium">M</td>
                    <td className="p-1.5">93 - 98</td>
                    <td className="p-1.5">75 - 80</td>
                    <td className="p-1.5">101 - 106</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 font-medium">G</td>
                    <td className="p-1.5">99 - 104</td>
                    <td className="p-1.5">81 - 86</td>
                    <td className="p-1.5">107 - 112</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <button
            type="button"
            disabled={esgotado}
            onClick={() => adicionarNaSacola(produto)}
            className="mt-6 w-full py-3 bg-amber-800 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-amber-900 active:scale-[0.98] disabled:bg-stone-300 disabled:active:scale-100 transition"
          >
            {esgotado ? 'Combinação Esgotada' : 'Adicionar Seleção à Sacola'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Foto com zoom: no computador amplia ao passar o mouse e acompanha o cursor;
 * no celular, um toque amplia (arrastar o dedo move a área) e outro toque volta ao normal.
 */
function ImagemComZoom({ src, alt }: { src: string; alt: string }) {
  const [ampliada, setAmpliada] = useState(false);
  const [origem, setOrigem] = useState({ x: 50, y: 50 });
  const ultimoPonteiro = useRef<string>('mouse');

  const moverOrigem = (evento: PointerEvent<HTMLDivElement>) => {
    const area = evento.currentTarget.getBoundingClientRect();
    const x = ((evento.clientX - area.left) / area.width) * 100;
    const y = ((evento.clientY - area.top) / area.height) * 100;
    setOrigem({ x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
  };

  return (
    <div
      className={`relative aspect-[4/3] sm:aspect-[4/5] overflow-hidden ${ampliada ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
      style={{ touchAction: ampliada ? 'none' : 'auto' }}
      onPointerEnter={(evento) => {
        ultimoPonteiro.current = evento.pointerType;
        if (evento.pointerType === 'mouse') {
          moverOrigem(evento);
          setAmpliada(true);
        }
      }}
      onPointerLeave={(evento) => {
        if (evento.pointerType === 'mouse') setAmpliada(false);
      }}
      onPointerDown={(evento) => {
        ultimoPonteiro.current = evento.pointerType;
      }}
      onPointerMove={(evento) => {
        if (evento.pointerType === 'mouse' || ampliada) moverOrigem(evento);
      }}
      onClick={(evento) => {
        if (ultimoPonteiro.current === 'mouse') return;
        if (!ampliada) {
          const area = evento.currentTarget.getBoundingClientRect();
          setOrigem({
            x: ((evento.clientX - area.left) / area.width) * 100,
            y: ((evento.clientY - area.top) / area.height) * 100,
          });
        }
        setAmpliada((atual) => !atual);
      }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG;
        }}
        style={{ transform: ampliada ? 'scale(2)' : 'scale(1)', transformOrigin: `${origem.x}% ${origem.y}%` }}
        className="w-full h-full object-cover transition-transform duration-200 ease-out select-none"
      />
      <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-white/85 px-2 py-1 text-[10px] text-stone-600">
        <span className="hidden md:inline">Passe o mouse para ampliar</span>
        <span className="md:hidden">{ampliada ? 'Toque para voltar' : 'Toque para ampliar'}</span>
      </span>
    </div>
  );
}
