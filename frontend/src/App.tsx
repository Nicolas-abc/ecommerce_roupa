import { useState } from 'react';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ExchangePortal } from './pages/ExchangePortal';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { StorefrontPage } from './pages/StorefrontPage';
import { Header } from './components/layout/Header';
import { NotificationBanner } from './components/layout/NotificationBanner';
import { ProductModal } from './components/storefront/ProductModal';
import { VariantModal } from './components/admin/VariantModal';
import { EditProductModal } from './components/admin/EditProductModal';
import { CartDrawer } from './components/cart/CartDrawer';
import { useAppController } from './hooks/useAppController';
import { useOrderTracking } from './hooks/useOrderTracking';
import { FALLBACK_IMG, formatarMoeda } from './utils/display';

/** Composição da aplicação: cabeçalho, telas (pela aba ativa) e modais. O estado vive nos hooks. */
export function App() {
  const [acompanhamentoAberto, setAcompanhamentoAberto] = useState(false);
  const acompanhamento = useOrderTracking(acompanhamentoAberto);
  const app = useAppController();
  const { abaAtiva, setAbaAtiva, admin } = app;
  const { login, dashboard, variantModal, editModal } = admin;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      <Header
        abaAtiva={abaAtiva}
        setAbaAtiva={setAbaAtiva}
        adminLogado={login.adminLogado}
        setAcompanhamentoAberto={setAcompanhamentoAberto}
        setSacolaAberta={app.setSacolaAberta}
        sacola={app.sacola}
      />
      <NotificationBanner notificacao={app.notificacao} setNotificacao={app.setNotificacao} />

      <StorefrontPage
        abaAtiva={abaAtiva}
        busca={app.busca}
        setBusca={app.setBusca}
        categorias={app.categorias}
        contagemCategorias={app.contagemCategorias}
        contagemTamanhos={app.contagemTamanhos}
        contagemCores={app.contagemCores}
        categoriaFiltro={app.categoriaFiltro}
        setCategoriaFiltro={app.setCategoriaFiltro}
        carregando={app.carregando}
        produtosFiltrados={app.produtosFiltrados}
        obterVarianteAtiva={app.obterVarianteAtiva}
        setSelecaoCard={app.setSelecaoCard}
        setProdutoModal={app.setProdutoModal}
        adicionarNaSacola={app.adicionarNaSacola}
        fallbackImage={FALLBACK_IMG}
        formatarMoeda={formatarMoeda}
        ordenacao={app.ordenacao}
        setOrdenacao={app.setOrdenacao}
        filtroTamanho={app.filtroTamanho}
        setFiltroTamanho={app.setFiltroTamanho}
        filtroCor={app.filtroCor}
        setFiltroCor={app.setFiltroCor}
        somenteFavoritos={app.somenteFavoritos}
        setSomenteFavoritos={app.setSomenteFavoritos}
        tamanhosDisponiveis={app.tamanhosDisponiveis}
        coresDisponiveis={app.coresDisponiveis}
        filtrosExtrasAtivos={app.filtrosExtrasAtivos}
        limparFiltros={app.limparFiltros}
        favoritos={app.favoritos}
        ehFavorito={app.ehFavorito}
        alternarFavorito={app.alternarFavorito}
      />
      <ExchangePortal
        abaAtiva={abaAtiva}
        handleSolicitarTroca={app.handleSolicitarTroca}
        trocaPedidoId={app.trocaPedidoId}
        setTrocaPedidoId={app.setTrocaPedidoId}
        trocaAcao={app.trocaAcao}
        setTrocaAcao={app.setTrocaAcao}
        trocaMotivo={app.trocaMotivo}
        setTrocaMotivo={app.setTrocaMotivo}
        protocoloTroca={app.protocoloTroca}
        trocaEmail={app.trocaEmail}
        setTrocaEmail={app.setTrocaEmail}
        pedidoTroca={app.pedidoTroca}
        buscarPedidoParaPosVenda={app.buscarPedidoParaPosVenda}
        buscandoPedidoTroca={app.buscandoPedidoTroca}
        itemPedidoId={app.itemPedidoId}
        setItemPedidoId={app.setItemPedidoId}
        quantidadeDevolvida={app.quantidadeDevolvida}
        setQuantidadeDevolvida={app.setQuantidadeDevolvida}
        varianteDesejadaSku={app.varianteDesejadaSku}
        setVarianteDesejadaSku={app.setVarianteDesejadaSku}
        opcoesTroca={app.opcoesTroca}
      />
      <AdminLoginPage abaAtiva={abaAtiva} {...login} />
      {abaAtiva === 'admin' && login.adminLogado && <AdminDashboard dashboard={dashboard} />}
      {acompanhamentoAberto && (
        <OrderTrackingPage {...acompanhamento} onClose={() => setAcompanhamentoAberto(false)} />
      )}

      <ProductModal
        produtoModal={app.produtoModal}
        setProdutoModal={app.setProdutoModal}
        obterVarianteAtiva={app.obterVarianteAtiva}
        adicionarNaSacola={app.adicionarNaSacola}
        setSelecaoCard={app.setSelecaoCard}
        ehFavorito={app.ehFavorito}
        alternarFavorito={app.alternarFavorito}
      />
      <VariantModal variantModal={variantModal} />
      <EditProductModal editModal={editModal} />
      <CartDrawer loja={app} />
    </div>
  );
}

export default App;
