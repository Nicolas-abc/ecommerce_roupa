import { useState } from 'react';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ExchangePortal } from './pages/ExchangePortal';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { StorefrontPage } from './pages/StorefrontPage';
import { useAppController } from './hooks/useAppController';
import { useOrderTracking } from './hooks/useOrderTracking';
import { FALLBACK_IMG, formatarMoeda } from './utils/display';

export function App() {
  const [acompanhamentoAberto, setAcompanhamentoAberto] = useState(false);
  const acompanhamento = useOrderTracking(acompanhamentoAberto);
  const {
    abaAtiva, setAbaAtiva, carregando, notificacao, setNotificacao,
    categoriaFiltro, setCategoriaFiltro, busca, setBusca, setSelecaoCard, produtoModal,
    setProdutoModal, sacolaAberta, setSacolaAberta, sacola, checkoutAberto,
    setCheckoutAberto, clienteNome, setClienteNome, clienteEmail, setClienteEmail,
    clienteCpf, setClienteCpf, metodoPagamento, setMetodoPagamento, processandoPedido,
    enderecoEntrega, setEnderecoEntrega,
    pedidoParaPagamento, confirmandoPagamento, confirmarPagamentoSimulado,
    revisandoPedido, erroPagamento, editarDadosCheckout, criarPedidoParaPagamento,
    cancelarPedidoPendente, buscandoCep, mensagemCep,
    freteDisponivel, buscandoFrete, erroFrete,
    trocaPedidoId,
    setTrocaPedidoId,
    trocaEmail,
    setTrocaEmail,
    pedidoTroca,
    buscarPedidoParaPosVenda,
    buscandoPedidoTroca,
    itemPedidoId,
    setItemPedidoId,
    quantidadeDevolvida,
    setQuantidadeDevolvida,
    varianteDesejadaSku,
    setVarianteDesejadaSku,
    produtoSelecionado,
    trocaAcao,
    setTrocaAcao,
    trocaMotivo,
    setTrocaMotivo, protocoloTroca, categorias, produtosFiltrados, obterVarianteAtiva,
    adicionarNaSacola, alterarQtdSacola, subtotalSacola, freteSacola, totalSacola,
    finalizarCompra, handleSolicitarTroca, admin,
  } = useAppController();
  const { login, dashboard, variantModal } = admin;

  // ==========================================================================
  // 8. INTERFACE VISUAL (JSX)
  // ==========================================================================
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      {/* --------------------------------------------------------------------
          8.1 CABEÇALHO INTELIGENTE (VITRINE PÚBLICA VS. SESSÃO DO LOJISTA)
         -------------------------------------------------------------------- */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <button
              onClick={() => {
                if (!login.adminLogado) window.history.pushState({}, '', '/');
                setAbaAtiva('vitrine');
              }}
              className="text-xl tracking-[0.22em] font-semibold uppercase text-stone-950"
            >
              ATELIER MODA
            </button>
            <nav className="hidden md:flex items-center gap-6 text-sm">
              <button
                onClick={() => {
                  if (!login.adminLogado) window.history.pushState({}, '', '/');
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
                  if (!login.adminLogado) window.history.pushState({}, '', '/');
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

              {login.adminLogado && (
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
            <div className="flex md:hidden gap-2 text-xs">
              <button
                onClick={() => setAbaAtiva('vitrine')}
                className="px-2.5 py-1 rounded bg-stone-100"
              >
                Loja
              </button>
              <button
                onClick={() => setAbaAtiva('trocas')}
                className="px-2.5 py-1 rounded bg-stone-100"
              >
                Trocas
              </button>
              <button
                type="button"
                onClick={() => setAcompanhamentoAberto(true)}
                className="px-2.5 py-1 rounded bg-stone-100"
              >
                Pedido
              </button>
              {login.adminLogado && (
                <button
                  onClick={() => setAbaAtiva('admin')}
                  className="px-2.5 py-1 rounded bg-amber-100 text-amber-900 font-medium"
                >
                  Painel
                </button>
              )}
            </div>
            <button
              onClick={() => setSacolaAberta(true)}
              className="px-4 py-2 rounded-full bg-stone-900 text-white text-xs uppercase tracking-wider font-medium hover:bg-stone-800 transition"
            >
              Sacola ({sacola.reduce((s, i) => s + i.quantidade, 0)})
            </button>
          </div>
        </div>
      </header>

      {/* --------------------------------------------------------------------
          8.2 BANNER DE FEEDBACK (SUCESSO / ERRO)
         -------------------------------------------------------------------- */}
      {notificacao && (
        <div
          className={`max-w-7xl mx-auto mt-4 px-4 sm:px-6 ${
            notificacao.tipo === 'ok' ? 'text-emerald-900' : 'text-rose-900'
          }`}
        >
          <div
            className={`p-3.5 rounded-lg border text-sm flex justify-between items-center ${
              notificacao.tipo === 'ok'
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <span>{notificacao.texto}</span>
            <button onClick={() => setNotificacao(null)} className="font-bold px-2">
              ×
            </button>
          </div>
        </div>
      )}

      <StorefrontPage
        {...{
          abaAtiva,
          busca,
          setBusca,
          categorias,
          categoriaFiltro,
          setCategoriaFiltro,
          carregando,
          produtosFiltrados,
          obterVarianteAtiva,
          setSelecaoCard,
          setProdutoModal,
          adicionarNaSacola,
          fallbackImage: FALLBACK_IMG,
          formatarMoeda,
        }}
      />
      <ExchangePortal
        {...{
          abaAtiva,
          handleSolicitarTroca,
          trocaPedidoId,
          setTrocaPedidoId,
          trocaAcao,
          setTrocaAcao,
          trocaMotivo,
          setTrocaMotivo,
          protocoloTroca,
          trocaEmail,
          setTrocaEmail,
          pedidoTroca,
          buscarPedidoParaPosVenda,
          buscandoPedidoTroca,
          itemPedidoId,
          setItemPedidoId,
          quantidadeDevolvida,
          setQuantidadeDevolvida,
          varianteDesejadaSku,
          setVarianteDesejadaSku,
          produtoSelecionado,
        }}
      />
      <AdminLoginPage abaAtiva={abaAtiva} {...login} />
      {abaAtiva === 'admin' && login.adminLogado && (
        <AdminDashboard dashboard={dashboard} />
      )}
      {acompanhamentoAberto && (
        <OrderTrackingPage
          {...acompanhamento}
          onClose={() => setAcompanhamentoAberto(false)}
        />
      )}

      {/* ====================================================================
          9. MODAIS E GAVETA LATERAL (SACOLA, CHECKOUT E DETALHES DA PEÇA)
         ==================================================================== */}

      {/* 9.1 Modal de Detalhes do Produto & Guia de Medidas */}
      {produtoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-xl">
            <div className="bg-stone-100 aspect-[4/5] md:aspect-auto">
              <img
                src={
                  obterVarianteAtiva(produtoModal)?.imagemUrl ||
                  produtoModal.imagemUrl ||
                  FALLBACK_IMG
                }
                alt={produtoModal.nome}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG;
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <span className="text-[11px] uppercase tracking-wider text-stone-400">
                    {produtoModal.categoria}
                  </span>
                  <button
                    onClick={() => setProdutoModal(null)}
                    className="text-stone-400 hover:text-stone-900 text-lg font-bold"
                  >
                    ×
                  </button>
                </div>
                <h2 className="text-xl font-medium mt-1">{produtoModal.nome}</h2>
                <p className="text-lg font-semibold mt-1">
                  {formatarMoeda(produtoModal.precoBase)}
                </p>
                {produtoModal.descricao && (
                  <p className="text-xs text-stone-600 mt-3 leading-relaxed">
                    {produtoModal.descricao}
                  </p>
                )}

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
                disabled={
                  !obterVarianteAtiva(produtoModal) ||
                  (obterVarianteAtiva(produtoModal)?.quantidadeEstoque ?? 0) <= 0
                }
                onClick={() => adicionarNaSacola(produtoModal)}
                className="mt-6 w-full py-3 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-stone-800 disabled:bg-stone-300"
              >
                {(obterVarianteAtiva(produtoModal)?.quantidadeEstoque ?? 0) <= 0
                  ? 'Combinação Esgotada'
                  : 'Adicionar Seleção à Sacola'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9.2 Modal Admin: Adicionar Variante a Produto Existente */}
      {variantModal.produtoParaVariante && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium">Nova Variante — {variantModal.produtoParaVariante.nome}</h3>
              <button
                onClick={() => variantModal.setProdutoParaVariante(null)}
                className="text-stone-400 hover:text-stone-900 font-bold"
              >
                ×
              </button>
            </div>
            <form onSubmit={variantModal.handleAdicionarVariante} className="space-y-3">
              <input
                required
                placeholder="Código SKU (ex: CAM-LIN-AZL-P)"
                value={variantModal.varSku}
                onChange={(e) => variantModal.setVarSku(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Cor (ex: Azul Marinho)"
                  value={variantModal.varCor}
                  onChange={(e) => variantModal.setVarCor(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
                <select
                  value={variantModal.varTamanho}
                  onChange={(e) => variantModal.setVarTamanho(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                >
                  <option>PP</option>
                  <option>P</option>
                  <option>M</option>
                  <option>G</option>
                  <option>GG</option>
                  <option>Único</option>
                </select>
              </div>
              <input
                type="number"
                min={0}
                required
                placeholder="Quantidade em estoque"
                value={variantModal.varEstoque}
                onChange={(e) => variantModal.setVarEstoque(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <input
                placeholder="URL da foto específica desta cor (opcional)"
                value={variantModal.varImagem}
                onChange={(e) => variantModal.setVarImagem(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium"
              >
                Adicionar Variante
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 9.3 Gaveta Lateral: Sacola de Compras & Checkout */}
      {sacolaAberta && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 overflow-y-auto shadow-2xl">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-stone-200">
                <h2 className="text-lg font-medium">Sua Sacola</h2>
                <button
                  onClick={() => {
                    setSacolaAberta(false);
                    setCheckoutAberto(false);
                  }}
                  className="text-xl text-stone-400 hover:text-stone-900"
                >
                  ×
                </button>
              </div>

              {sacola.length === 0 ? (
                <p className="text-sm text-stone-500 py-12 text-center">
                  Sua sacola está vazia no momento.
                </p>
              ) : (
                <div className="divide-y divide-stone-200 my-4">
                  {sacola.map((item) => (
                    <div key={item.variante.sku} className="py-3 flex gap-3 items-center">
                      <img
                        src={item.imagemCapa || FALLBACK_IMG}
                        alt={item.nomeProduto}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_IMG;
                        }}
                        className="w-14 h-16 object-cover rounded bg-stone-100"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.nomeProduto}</p>
                        <p className="text-xs text-stone-500">
                          {item.variante.cor} • Tam {item.variante.tamanho}
                        </p>
                        <p className="text-xs font-semibold mt-0.5">
                          {formatarMoeda(item.precoUnitario * item.quantidade)}
                        </p>
                      </div>
                      {!pedidoParaPagamento && <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => alterarQtdSacola(item.variante.sku, -1)}
                          className="w-6 h-6 border border-stone-300 rounded text-xs"
                        >
                          -
                        </button>
                        <span className="text-xs w-5 text-center">{item.quantidade}</span>
                        <button
                          onClick={() => alterarQtdSacola(item.variante.sku, 1)}
                          className="w-6 h-6 border border-stone-300 rounded text-xs"
                        >
                          +
                        </button>
                      </div>}
                    </div>
                  ))}
                </div>
              )}

              {checkoutAberto && sacola.length > 0 && !pedidoParaPagamento && !revisandoPedido && (
                <form
                  onSubmit={finalizarCompra}
                  className="mt-4 pt-4 border-t border-stone-200 space-y-3"
                >
                  <p className="text-xs uppercase tracking-wider font-semibold text-stone-700">
                    Dados do comprador e forma de pagamento
                  </p>
                  <input
                    required
                    placeholder="Nome completo"
                    value={clienteNome}
                    onChange={(e) => setClienteNome(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                  <input
                    type="email"
                    required
                    placeholder="E-mail para acompanhamento"
                    value={clienteEmail}
                    onChange={(e) => setClienteEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                  <input
                    required
                    placeholder="CPF (apenas números)"
                    value={clienteCpf}
                    onChange={(e) => setClienteCpf(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                  <p className="text-xs uppercase tracking-wider font-semibold text-stone-700 pt-2">Endereço de entrega</p>
                  <input required id="endereco-cep" inputMode="numeric" pattern="[0-9]{8}" maxLength={8} placeholder="CEP (8 números)"
                    aria-describedby="mensagem-consulta-cep"
                    value={enderecoEntrega.cep} onChange={(e) => {
                      const cep = e.target.value.replace(/\D/g, '').slice(0, 8);
                      setEnderecoEntrega((atual) => cep === atual.cep ? atual : {
                        ...atual, cep, logradouro: '', bairro: '', cidade: '', estado: '',
                      });
                    }}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                  <p id="mensagem-consulta-cep" role="status" aria-live="polite" className={`text-xs ${mensagemCep.includes('não encontrado') || mensagemCep.includes('Não foi possível') ? 'text-amber-800' : 'text-stone-500'}`}>
                    {buscandoCep ? 'Consultando o CEP...' : mensagemCep}
                  </p>
                  <input required placeholder="Rua / Avenida" value={enderecoEntrega.logradouro}
                    onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, logradouro: e.target.value })}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required placeholder="Número" value={enderecoEntrega.numero} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, numero: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                    <input placeholder="Complemento (opcional)" value={enderecoEntrega.complemento} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, complemento: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                  </div>
                  <input required placeholder="Bairro" value={enderecoEntrega.bairro} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, bairro: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required placeholder="Cidade" value={enderecoEntrega.cidade} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, cidade: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                    <input required placeholder="UF" maxLength={2} value={enderecoEntrega.estado} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, estado: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
                  </div>
                  <p className="text-xs text-stone-500">
                    {buscandoFrete
                      ? 'Calculando estimativa para envio a partir de Maceió/AL...'
                      : erroFrete
                        ? erroFrete
                        : !freteDisponivel
                          ? 'Informe um CEP válido para calcular a UF de destino e estimar o frete.'
                          : `Frete estimado desde Maceió/AL: ${freteSacola === 0 ? 'Grátis' : formatarMoeda(freteSacola)}${subtotalSacola >= 299 ? ' (grátis para compras a partir de R$ 299)' : ' (simulação acadêmica)'}`}
                  </p>
                  <select
                    value={metodoPagamento}
                    onChange={(e) => setMetodoPagamento(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    <option value="PIX">PIX (simulação)</option>
                    <option value="CARTAO_CREDITO">Cartão de Crédito (simulação)</option>
                    <option value="BOLETO">Boleto Bancário (simulação)</option>
                  </select>
                  <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-3">
                    O frete é uma estimativa acadêmica baseada no CEP e não consulta transportadoras.
                    Primeiro você revisa o pedido; depois ele será registrado e o pagamento simulado poderá ser aprovado.
                  </p>
                  <button
                    type="submit"
                    disabled={processandoPedido || buscandoFrete || !freteDisponivel}
                    className="w-full py-3 bg-emerald-800 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-emerald-900"
                  >
                    {processandoPedido
                      ? 'Processando...'
                      : 'Revisar pedido'}
                  </button>
                </form>
              )}

              {checkoutAberto && revisandoPedido && !pedidoParaPagamento && (
                <section className="mt-4 pt-4 border-t border-stone-200 space-y-3">
                  <p className="text-xs uppercase tracking-wider font-semibold text-stone-700">Revise antes de confirmar</p>
                  <div className="divide-y divide-stone-100">
                    {sacola.map((item) => (
                      <div key={item.variante.sku} className="py-2 flex justify-between gap-3 text-sm">
                        <span>{item.quantidade} × {item.nomeProduto} ({item.variante.cor}, {item.variante.tamanho})</span>
                        <strong>{formatarMoeda(item.precoUnitario * item.quantidade)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="text-sm text-stone-600 space-y-1">
                    <p><strong>Cliente:</strong> {clienteNome} · {clienteEmail}</p>
                    <p><strong>Endereço:</strong> {enderecoEntrega.logradouro}, {enderecoEntrega.numero}{enderecoEntrega.complemento ? `, ${enderecoEntrega.complemento}` : ''} — {enderecoEntrega.bairro}, {enderecoEntrega.cidade}/{enderecoEntrega.estado}, CEP {enderecoEntrega.cep}</p>
                    <p><strong>Pagamento:</strong> {metodoPagamento.replaceAll('_', ' ')} (simulado)</p>
                  </div>
                  <div className="border-t border-stone-200 pt-2 text-sm space-y-1">
                    <p className="flex justify-between"><span>Subtotal</span><span>{formatarMoeda(subtotalSacola)}</span></p>
                    <p className="flex justify-between"><span>Frete estimado</span><span>{freteSacola === 0 ? 'Grátis' : formatarMoeda(freteSacola)}</span></p>
                    <p className="flex justify-between font-semibold"><span>Total estimado</span><span>{formatarMoeda(totalSacola)}</span></p>
                  </div>
                  <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-3">O frete é uma estimativa acadêmica baseada na UF de destino, com origem em Maceió/AL. A cotação e o valor final usam a mesma regra do backend; nenhum serviço de entrega é consultado.</p>
                  <button type="button" onClick={editarDadosCheckout} className="w-full py-2 border border-stone-300 rounded-lg text-xs uppercase tracking-widest">Voltar e corrigir dados</button>
                  <button type="button" onClick={() => void criarPedidoParaPagamento()} disabled={processandoPedido} className="w-full py-3 bg-emerald-800 text-white rounded-lg text-xs uppercase tracking-widest font-medium disabled:bg-stone-400">
                    {processandoPedido ? 'Criando pedido...' : 'Confirmar dados e continuar ao pagamento'}
                  </button>
                </section>
              )}

              {checkoutAberto && pedidoParaPagamento && (
                <section className="mt-4 pt-4 border-t border-stone-200 space-y-3">
                  <p className="text-xs uppercase tracking-wider font-semibold text-stone-700">
                    Pagamento do pedido #{pedidoParaPagamento.id}
                  </p>
                  <p className="text-sm text-stone-600">
                    Pedido criado em {new Date(pedidoParaPagamento.criadoEm).toLocaleString('pt-BR')}.
                    O estoque está reservado até {pedidoParaPagamento.expiraEm ? new Date(pedidoParaPagamento.expiraEm).toLocaleString('pt-BR') : 'o prazo expirar'}.
                  </p>
                  <p className="text-sm">
                    Forma escolhida: <strong>{pedidoParaPagamento.metodoPagamento.replaceAll('_', ' ')}</strong>
                  </p>
                  <div className="text-sm border-y border-stone-100 py-2 space-y-1">
                    {pedidoParaPagamento.itens.map((item) => (
                      <p key={item.id} className="flex justify-between gap-3"><span>{item.quantidade} × {item.nomeProduto} ({item.cor}, {item.tamanho})</span><span>{formatarMoeda(Number(item.precoUnitario) * item.quantidade)}</span></p>
                    ))}
                    <p className="flex justify-between text-stone-500"><span>Frete</span><span>{Number(pedidoParaPagamento.valorFrete) === 0 ? 'Grátis' : formatarMoeda(pedidoParaPagamento.valorFrete)}</span></p>
                  </div>
                  <p className="text-sm">
                    Total: <strong>{formatarMoeda(pedidoParaPagamento.valorTotal)}</strong>
                  </p>
                  <p className="text-xs text-stone-600">Entrega: {pedidoParaPagamento.enderecoLogradouro}, {pedidoParaPagamento.enderecoNumero}{pedidoParaPagamento.enderecoComplemento ? `, ${pedidoParaPagamento.enderecoComplemento}` : ''} — {pedidoParaPagamento.enderecoBairro}, {pedidoParaPagamento.enderecoCidade}/{pedidoParaPagamento.enderecoEstado}, CEP {pedidoParaPagamento.enderecoCep}</p>
                  {erroPagamento && <p role="alert" className="text-xs text-red-800 bg-red-50 rounded-lg p-3">{erroPagamento}</p>}
                  <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-3">
                    Esta é uma aprovação simulada para o trabalho da faculdade. O sistema não
                    enviará cobrança. Se você fechar a página, poderá retomar em “Acompanhar pedido”.
                  </p>
                  <button
                    type="button"
                    onClick={() => void confirmarPagamentoSimulado()}
                    disabled={confirmandoPagamento}
                    className="w-full py-3 bg-emerald-800 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-emerald-900 disabled:bg-stone-400"
                  >
                    {confirmandoPagamento ? 'Confirmando...' : 'Aprovar pagamento simulado'}
                  </button>
                  <button type="button" onClick={() => void cancelarPedidoPendente()} disabled={processandoPedido || confirmandoPagamento} className="w-full py-2 border border-stone-300 rounded-lg text-xs uppercase tracking-widest disabled:opacity-50">
                    {processandoPedido ? 'Cancelando...' : 'Cancelar pedido e corrigir dados'}
                  </button>
                </section>
              )}
            </div>

            {sacola.length > 0 && (
              <div className="pt-4 border-t border-stone-200 space-y-2 text-sm">
                <div className="flex justify-between text-stone-500">
                  <span>Subtotal</span>
                  <span>{formatarMoeda(subtotalSacola)}</span>
                </div>
                <div className="flex justify-between text-stone-500">
                  <span>Frete {subtotalSacola >= 299 ? '(Grátis ≥ R$ 299)' : '(estimativa acadêmica)'}</span>
                  <span>{buscandoFrete ? 'Calculando...' : freteDisponivel ? freteSacola === 0 ? 'Grátis' : formatarMoeda(freteSacola) : subtotalSacola >= 299 ? 'Grátis' : 'Informe o CEP'}</span>
                </div>
                <div className="flex justify-between font-semibold text-base pt-2 border-t border-stone-100">
                  <span>Total</span>
                  <span>{formatarMoeda(totalSacola)}</span>
                </div>
                {!checkoutAberto && (
                  <button
                    type="button"
                    onClick={() => setCheckoutAberto(true)}
                    className="mt-3 w-full py-3 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-stone-800"
                  >
                    Ir para Pagamento
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
