import { useEffect, useRef } from 'react';
import type { AdminDashboardProps } from '../types/adminDashboard';
import { solicitacaoPendente } from '../utils/orderStatus';
import { ProductForm } from '../components/admin/ProductForm';
import { InventoryPanel } from '../components/admin/InventoryPanel';
import { SalesPanel } from '../components/admin/SalesPanel';

export function AdminDashboard(props: AdminDashboardProps) {
  const {
    handleLogoutAdmin,
    kpis,
    abaAdmin,
    setAbaAdmin,
    resumoVendas,
    productForm,
    inventory,
    sales,
    formatarMoeda,
  } = props.dashboard;

  const pendentesPosVenda = resumoVendas.pendentes.reduce(
    (total, pedido) => total + pedido.solicitacoesTroca.filter((solicitacao) => solicitacaoPendente(solicitacao.status)).length,
    0
  );

  // Mantém vendas e solicitações em dia enquanto o painel está aberto: o cliente pode
  // pedir troca ou devolução em outro aparelho, e o lojista precisa ver sem recarregar.
  const recarregarRef = useRef(sales.carregarDados);
  useEffect(() => {
    recarregarRef.current = sales.carregarDados;
  });
  useEffect(() => {
    const recarregar = () => {
      if (document.visibilityState === 'visible') void recarregarRef.current();
    };
    const intervalo = window.setInterval(recarregar, 30_000);
    document.addEventListener('visibilitychange', recarregar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', recarregar);
    };
  }, []);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
          <div className="flex justify-between items-center">
            <p className="text-xs uppercase tracking-wider text-stone-500">
              Sessão Administrativa Ativa
            </p>
            <button
              type="button"
              onClick={handleLogoutAdmin}
              className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs text-stone-700 hover:bg-stone-100"
            >
              Sair do Admin
            </button>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-stone-200">
              <p className="text-xs uppercase tracking-wider text-stone-400">Faturamento Total</p>
              <p className="text-2xl font-semibold mt-1">{formatarMoeda(kpis.faturamento)}</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-stone-200">
              <p className="text-xs uppercase tracking-wider text-stone-400">Pedidos Realizados</p>
              <p className="text-2xl font-semibold mt-1">{kpis.totalPedidos}</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-stone-200">
              <p className="text-xs uppercase tracking-wider text-stone-400">Peças em Estoque</p>
              <p className="text-2xl font-semibold mt-1">{kpis.totalPecas} un.</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-stone-200">
              <p className="text-xs uppercase tracking-wider text-stone-400">
                SKUs Estoque Crítico (≤ 3)
              </p>
              <p
                className={`text-2xl font-semibold mt-1 ${
                  kpis.criticos > 0 ? 'text-amber-600' : 'text-emerald-600'
                }`}
              >
                {kpis.criticos}
              </p>
            </div>
          </section>

          <nav
            aria-label="Seções do painel administrativo"
            className="flex gap-2 border-b border-stone-200"
          >
            <button
              type="button"
              onClick={() => setAbaAdmin('catalogo')}
              aria-current={abaAdmin === 'catalogo' ? 'page' : undefined}
              className={`px-4 py-3 text-sm border-b-2 transition ${
                abaAdmin === 'catalogo'
                  ? 'border-stone-900 font-medium text-stone-950'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              Catálogo e Estoque
            </button>
            <button
              type="button"
              onClick={() => setAbaAdmin('vendas')}
              aria-current={abaAdmin === 'vendas' ? 'page' : undefined}
              className={`px-4 py-3 text-sm border-b-2 transition ${
                abaAdmin === 'vendas'
                  ? 'border-stone-900 font-medium text-stone-950'
                  : 'border-transparent text-stone-500 hover:text-stone-900'
              }`}
            >
              Vendas
              <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs">
                {resumoVendas.totalPedidos}
              </span>
              {pendentesPosVenda > 0 && (
                <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  {pendentesPosVenda} troca/devolução
                </span>
              )}
            </button>
          </nav>

          <div
            className={
              abaAdmin === 'vendas'
                ? 'grid grid-cols-1 gap-8'
                : 'grid grid-cols-1 lg:grid-cols-12 gap-8'
            }
          >
            {abaAdmin === 'catalogo' && <ProductForm abaAdmin={abaAdmin} model={productForm} />}
            <div className={abaAdmin === 'vendas' ? 'space-y-8' : 'lg:col-span-7 space-y-8'}>
              <InventoryPanel abaAdmin={abaAdmin} model={inventory} />
              <SalesPanel abaAdmin={abaAdmin} model={sales} />
            </div>
          </div>
        </main>
  );
}
