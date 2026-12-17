import { useMemo, useRef, useState } from 'react';
import type { AbaAdmin, AdminInventoryModel } from '../../types/adminDashboard';
import { usePaginacao } from '../../hooks/usePaginacao';
import { Paginacao } from '../ui/Paginacao';

interface InventoryPanelProps {
  abaAdmin: AbaAdmin;
  model: AdminInventoryModel;
}

const PECAS_POR_PAGINA = 8;
const ESTOQUE_BAIXO = 3;

type FiltroEstoque = 'todos' | 'baixo' | 'esgotado';

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');
}

export function InventoryPanel({ abaAdmin, model }: InventoryPanelProps) {
  const {
    produtos,
    formatarMoeda,
    setProdutoParaVariante,
    setProdutoEmEdicao,
    handleExcluirProduto,
    handleAjustarEstoque,
  } = model;
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [filtroEstoque, setFiltroEstoque] = useState<FiltroEstoque>('todos');
  const [abertos, setAbertos] = useState<Set<number>>(new Set());
  const topoRef = useRef<HTMLElement>(null);

  const categorias = useMemo(
    () => [...new Set(produtos.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [produtos]
  );

  const filtrados = useMemo(() => {
    const termo = normalizar(busca.trim());
    return produtos.filter((p) => {
      const correspondeBusca =
        !termo ||
        normalizar(p.nome).includes(termo) ||
        p.variantes.some((v) => normalizar(`${v.sku} ${v.cor}`).includes(termo));
      const correspondeCategoria = !categoria || p.categoria === categoria;
      const correspondeEstoque =
        filtroEstoque === 'todos' ||
        (filtroEstoque === 'baixo' &&
          p.variantes.some((v) => v.quantidadeEstoque > 0 && v.quantidadeEstoque <= ESTOQUE_BAIXO)) ||
        (filtroEstoque === 'esgotado' && p.variantes.some((v) => v.quantidadeEstoque === 0));
      return correspondeBusca && correspondeCategoria && correspondeEstoque;
    });
  }, [produtos, busca, categoria, filtroEstoque]);

  const paginacao = usePaginacao(
    filtrados,
    PECAS_POR_PAGINA,
    `${busca}|${categoria}|${filtroEstoque}`
  );

  const alternar = (id: number) =>
    setAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });

  const mudarPagina = (pagina: number) => {
    paginacao.irPara(pagina);
    topoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filtrosAtivos = busca.trim() !== '' || categoria !== '' || filtroEstoque !== 'todos';
  const campo =
    'h-10 rounded-lg border border-stone-200 bg-white px-3 text-sm focus:border-amber-800 focus:outline-none focus:ring-2 focus:ring-amber-800/15';

  return <>
              {abaAdmin === 'catalogo' && (
              <section ref={topoRef} className="bg-white p-6 rounded-xl border border-stone-200 scroll-mt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                  <h2 className="text-lg font-medium">Inventário por Peça & SKU</h2>
                  <p className="text-xs text-stone-500">
                    {produtos.length} {produtos.length === 1 ? 'peça cadastrada' : 'peças cadastradas'}
                  </p>
                </div>
                {produtos.length === 0 ? (
                  <p className="text-sm text-stone-500">Nenhuma peça cadastrada ainda.</p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2 mb-4">
                      <input
                        type="search"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Buscar por nome, SKU ou cor"
                        aria-label="Buscar peça"
                        className={campo}
                      />
                      <select
                        value={categoria}
                        onChange={(e) => setCategoria(e.target.value)}
                        aria-label="Filtrar por categoria"
                        className={campo}
                      >
                        <option value="">Todas as categorias</option>
                        {categorias.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <select
                        value={filtroEstoque}
                        onChange={(e) => setFiltroEstoque(e.target.value as FiltroEstoque)}
                        aria-label="Filtrar por estoque"
                        className={campo}
                      >
                        <option value="todos">Todo o estoque</option>
                        <option value="baixo">Estoque baixo (até {ESTOQUE_BAIXO} un.)</option>
                        <option value="esgotado">Com SKU esgotado</option>
                      </select>
                    </div>

                    {filtrados.length === 0 ? (
                      <div className="rounded-lg bg-stone-50 p-4 text-sm text-stone-500">
                        Nenhuma peça corresponde aos filtros.{' '}
                        {filtrosAtivos && (
                          <button
                            type="button"
                            onClick={() => {
                              setBusca('');
                              setCategoria('');
                              setFiltroEstoque('todos');
                            }}
                            className="font-medium text-amber-800 underline underline-offset-2"
                          >
                            Limpar filtros
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="divide-y divide-stone-200 rounded-xl border border-stone-200">
                        {paginacao.itensPagina.map((prod) => {
                          const aberto = abertos.has(prod.id);
                          const totalUnidades = prod.variantes.reduce((s, v) => s + v.quantidadeEstoque, 0);
                          const esgotados = prod.variantes.filter((v) => v.quantidadeEstoque === 0).length;
                          const baixos = prod.variantes.filter(
                            (v) => v.quantidadeEstoque > 0 && v.quantidadeEstoque <= ESTOQUE_BAIXO
                          ).length;
                          return (
                            <div key={prod.id} className={aberto ? 'bg-stone-50/60' : ''}>
                              <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 sm:p-4">
                                <button
                                  type="button"
                                  onClick={() => alternar(prod.id)}
                                  aria-expanded={aberto}
                                  className="flex flex-1 min-w-0 items-center gap-3 text-left"
                                >
                                  <svg
                                    aria-hidden="true"
                                    viewBox="0 0 20 20"
                                    className={`w-4 h-4 shrink-0 text-stone-400 transition-transform ${aberto ? 'rotate-90 text-amber-800' : ''}`}
                                  >
                                    <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  {prod.imagemUrl ? (
                                    <img
                                      src={prod.imagemUrl}
                                      alt=""
                                      className="w-10 h-12 rounded object-cover bg-stone-100 shrink-0"
                                    />
                                  ) : (
                                    <span className="w-10 h-12 rounded bg-stone-100 shrink-0" />
                                  )}
                                  <span className="min-w-0">
                                    <span className="block font-medium text-stone-900 truncate">{prod.nome}</span>
                                    <span className="block text-xs text-stone-500">
                                      {prod.categoria} • {formatarMoeda(prod.precoBase)}
                                    </span>
                                    <span className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                                      <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">
                                        {prod.variantes.length} SKU{prod.variantes.length === 1 ? '' : 's'} · {totalUnidades} un.
                                      </span>
                                      {baixos > 0 && (
                                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                                          {baixos} com estoque baixo
                                        </span>
                                      )}
                                      {esgotados > 0 && (
                                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-700">
                                          {esgotados} esgotado{esgotados === 1 ? '' : 's'}
                                        </span>
                                      )}
                                    </span>
                                  </span>
                                </button>
                                <div className="flex gap-2 sm:shrink-0 pl-7 sm:pl-0">
                                  <button
                                    type="button"
                                    onClick={() => setProdutoEmEdicao(prod)}
                                    className="px-2.5 py-1.5 text-xs rounded border border-stone-300 bg-white hover:bg-stone-100"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setProdutoParaVariante(prod)}
                                    className="px-2.5 py-1.5 text-xs rounded border border-stone-300 bg-white hover:bg-stone-100"
                                  >
                                    + Variante
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleExcluirProduto(prod)}
                                    className="px-2.5 py-1.5 text-xs rounded border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100"
                                  >
                                    Excluir
                                  </button>
                                </div>
                              </div>

                              {aberto && (
                                <div className="mx-3 mb-3 sm:mx-4 sm:mb-4 divide-y divide-stone-200 bg-white rounded-lg border border-stone-200">
                                  {prod.variantes.map((v) => (
                                    <div
                                      key={v.id}
                                      className="px-3 py-2 flex items-center justify-between text-xs"
                                    >
                                      <div>
                                        <span className="font-mono font-semibold text-stone-800">
                                          {v.sku}
                                        </span>{' '}
                                        — {v.cor} ({v.tamanho})
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAjustarEstoque(v.sku, v.quantidadeEstoque - 1)
                                          }
                                          className="w-9 h-9 md:w-6 md:h-6 rounded border border-stone-300 hover:bg-stone-100"
                                        >
                                          -
                                        </button>
                                        <span
                                          className={`w-12 text-center font-semibold ${
                                            v.quantidadeEstoque === 0
                                              ? 'text-rose-700'
                                              : v.quantidadeEstoque <= ESTOQUE_BAIXO
                                                ? 'text-amber-600'
                                                : 'text-stone-900'
                                          }`}
                                        >
                                          {v.quantidadeEstoque} un.
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAjustarEstoque(v.sku, v.quantidadeEstoque + 1)
                                          }
                                          className="w-9 h-9 md:w-6 md:h-6 rounded border border-stone-300 hover:bg-stone-100"
                                        >
                                          +
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <Paginacao
                      {...paginacao}
                      rotulo={filtrados.length === 1 ? 'peça' : 'peças'}
                      onMudar={mudarPagina}
                    />
                  </>
                )}
              </section>
              )}
  </>;
}
