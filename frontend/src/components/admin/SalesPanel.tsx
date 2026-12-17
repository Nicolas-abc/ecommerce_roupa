import { useRef, useState } from 'react';
import type { AbaAdmin, AdminSalesModel } from '../../types/adminDashboard';
import { obterRotuloAcaoPosVenda, obterRotuloStatusSolicitacao } from '../../utils/orderStatus';
import { PendingRequests } from './PendingRequests';
import { usePaginacao } from '../../hooks/usePaginacao';
import { Paginacao } from '../ui/Paginacao';

const VENDAS_POR_PAGINA = 10;

interface SalesPanelProps {
  abaAdmin: AbaAdmin;
  model: AdminSalesModel;
}

export function SalesPanel({ abaAdmin, model }: SalesPanelProps) {
  const {
    pedidos,
    produtos,
    vendasFiltradas,
    buscaVenda,
    setBuscaVenda,
    filtroStatusVendas,
    setFiltroStatusVendas,
    dataInicialVendas,
    setDataInicialVendas,
    dataFinalVendas,
    setDataFinalVendas,
    erroHistoricoVendas,
    carregarDados,
    handleMarcarEntregue,
    handleCancelarPedido,
    handleReceberSolicitacao,
    handleConcluirSolicitacao,
    codigosRastreio,
    setCodigoRastreio,
    handleMarcarEnviado,
    pedidoEnviandoId,
    pedidoExpandidoId,
    setPedidoExpandidoId,
    formatarMoeda,
  } = model;
  const [atualizando, setAtualizando] = useState(false);
  const topoRef = useRef<HTMLElement>(null);
  const paginacao = usePaginacao(
    vendasFiltradas,
    VENDAS_POR_PAGINA,
    `${buscaVenda}|${filtroStatusVendas}|${dataInicialVendas}|${dataFinalVendas}`
  );

  const mudarPagina = (pagina: number) => {
    paginacao.irPara(pagina);
    topoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const atualizarVendas = async () => {
    setAtualizando(true);
    try {
      await carregarDados();
    } finally {
      setAtualizando(false);
    }
  };

  return <>
              {abaAdmin === 'vendas' && (
              <section ref={topoRef} className="bg-white p-6 rounded-xl border border-stone-200 scroll-mt-4">
                <div className="flex flex-col gap-3 mb-5">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-medium">Histórico de Vendas</h2>
                      <p className="text-xs text-stone-500 mt-1">
                        Exibindo {vendasFiltradas.length} de {pedidos.length} vendas
                        <span aria-hidden="true"> · </span>
                        <button
                          type="button"
                          onClick={atualizarVendas}
                          disabled={atualizando}
                          className="font-medium text-stone-700 underline underline-offset-2 disabled:opacity-60"
                        >
                          {atualizando ? 'Atualizando...' : 'Atualizar'}
                        </button>
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 w-full lg:max-w-4xl">
                      <input
                        type="search"
                        aria-label="Buscar venda por número, cliente ou e-mail"
                        placeholder="Buscar número, cliente ou e-mail"
                        value={buscaVenda}
                        onChange={(e) => setBuscaVenda(e.target.value)}
                        className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                      />
                      <select
                        aria-label="Filtrar vendas por status"
                        value={filtroStatusVendas}
                        onChange={(e) =>
                          setFiltroStatusVendas(
                          e.target.value as typeof filtroStatusVendas
                          )
                        }
                        className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                      >
                        <option value="TODOS">Todos os status</option>
                        <option value="PENDENTE_PAGAMENTO">Pagamento pendente</option>
                        <option value="PAGO">Pago · aguardando entrega</option>
                        <option value="ENVIADO">Enviado</option>
                        <option value="ENTREGUE">Entrega confirmada</option>
                        <option value="TROCA_SOLICITADA">Troca solicitada</option>
                        <option value="DEVOLUCAO_SOLICITADA">Devolução solicitada</option>
                        <option value="CANCELADO">Pedido cancelado</option>
                        <option value="REEMBOLSADO">Reembolso concluído</option>
                        <option value="TROCA_CONCLUIDA">Troca concluída</option>
                        <option value="VALE_EMITIDO">Vale emitido</option>
                      </select>
                      <label className="flex flex-col gap-1 text-[11px] text-stone-500">
                        Data inicial
                        <input
                          type="date"
                          aria-label="Filtrar vendas a partir da data"
                          value={dataInicialVendas}
                          max={dataFinalVendas || undefined}
                          onChange={(e) => setDataInicialVendas(e.target.value)}
                          className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm text-stone-800"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-[11px] text-stone-500">
                        Data final
                        <input
                          type="date"
                          aria-label="Filtrar vendas até a data"
                          value={dataFinalVendas}
                          min={dataInicialVendas || undefined}
                          onChange={(e) => setDataFinalVendas(e.target.value)}
                          className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm text-stone-800"
                        />
                      </label>
                    </div>
                  </div>
                  {(buscaVenda || filtroStatusVendas !== 'TODOS' || dataInicialVendas || dataFinalVendas) && (
                    <button
                      type="button"
                      onClick={() => {
                        setBuscaVenda('');
                        setFiltroStatusVendas('TODOS');
                        setDataInicialVendas('');
                        setDataFinalVendas('');
                      }}
                      className="self-start text-xs text-stone-600 underline underline-offset-2"
                    >
                      Limpar filtros
                    </button>
                  )}
                </div>
                <PendingRequests
                  pedidos={pedidos}
                  produtos={produtos}
                  handleReceberSolicitacao={handleReceberSolicitacao}
                  handleConcluirSolicitacao={handleConcluirSolicitacao}
                />
                {pedidos.length === 0 ? (
                  erroHistoricoVendas ? (
                    <div className="flex flex-col items-start gap-2 rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
                      <p>Não foi possível carregar o histórico: {erroHistoricoVendas}</p>
                      <button
                        type="button"
                        onClick={carregarDados}
                        className="font-medium underline underline-offset-2"
                      >
                        Tentar novamente
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-stone-500">Nenhuma venda registrada ainda.</p>
                  )
                ) : vendasFiltradas.length === 0 ? (
                  <p className="rounded-lg bg-stone-50 p-4 text-sm text-stone-500">
                    Nenhuma venda corresponde aos filtros selecionados.
                  </p>
                ) : (
                  <>
                  <div className="space-y-3">
                    {paginacao.itensPagina.map((ped) => (
                      <div
                        key={ped.id}
                        className="p-4 rounded-xl border border-stone-200"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm">Venda #{ped.id}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                ped.status === 'ENTREGUE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ['TROCA_SOLICITADA', 'DEVOLUCAO_SOLICITADA'].includes(ped.status)
                                    ? 'bg-amber-100 text-amber-800'
                                    : ped.status === 'PENDENTE_PAGAMENTO'
                                      ? 'bg-amber-100 text-amber-800'
                                      : ped.status === 'CANCELADO'
                                        ? 'bg-stone-100 text-stone-600'
                                    : ped.status === 'CANCELADO' || ped.status === 'REEMBOLSADO'
                                      ? 'bg-stone-100 text-stone-600'
                                      : 'bg-sky-100 text-sky-800'
                              }`}
                            >
                              {ped.status === 'PENDENTE_PAGAMENTO'
                                ? 'Pagamento pendente'
                                : ped.status === 'PAGO'
                                  ? 'Pago · aguardando entrega'
                                  : ped.status === 'ENTREGUE'
                                  ? 'Entrega confirmada'
                                  : ped.status === 'ENVIADO'
                                    ? `Enviado${ped.codigoRastreio ? ` · ${ped.codigoRastreio}` : ''}`
                                    : ped.status === 'TROCA_SOLICITADA' || ped.status === 'DEVOLUCAO_SOLICITADA'
                                    ? ped.status === 'DEVOLUCAO_SOLICITADA' ? 'Devolução solicitada' : 'Troca solicitada'
                                    : ped.status === 'CANCELADO'
                                      ? 'Pedido cancelado'
                                      : ped.status === 'REEMBOLSADO'
                                        ? 'Reembolso concluído'
                                        : ped.status === 'TROCA_CONCLUIDA'
                                          ? 'Troca concluída'
                                          : ped.status === 'VALE_EMITIDO' ? 'Vale emitido'
                                    : ped.status}
                            </span>
                          </div>
                          <p className="text-xs text-stone-600 mt-1">
                            {ped.clienteNome} · {ped.clienteEmail}
                          </p>
                          <p className="text-xs text-stone-500 mt-1">
                            {new Date(ped.criadoEm).toLocaleString('pt-BR')} · {ped.metodoPagamento}
                          </p>
                          </div>
                          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-3">
                          <strong className="text-sm whitespace-nowrap">
                            {formatarMoeda(ped.valorTotal)}
                          </strong>
                          {ped.status === 'PAGO' && (
                            <div className="flex gap-1">
                              <input aria-label={`Código de rastreio do pedido ${ped.id}`} placeholder="Código de rastreio"
                                value={codigosRastreio[ped.id] || ''} onChange={(evento) => setCodigoRastreio(ped.id, evento.target.value)}
                                className="w-32 px-2 py-1.5 border border-stone-300 rounded text-xs" />
                              <button type="button" onClick={() => handleMarcarEnviado(ped.id)} disabled={pedidoEnviandoId !== null}
                                className="px-3 py-2 rounded-lg bg-sky-700 text-white text-xs font-medium hover:bg-sky-800 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60">
                                {pedidoEnviandoId === ped.id ? 'Registrando...' : 'Registrar envio'}
                              </button>
                            </div>
                          )}
                          {ped.status === 'ENVIADO' && (
                            <button
                              type="button"
                              onClick={() => handleMarcarEntregue(ped.id)}
                              className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 whitespace-nowrap"
                            >
                              Confirmar entrega
                            </button>
                          )}
                          {['PENDENTE_PAGAMENTO', 'PAGO'].includes(ped.status) && (
                            <button type="button" onClick={() => handleCancelarPedido(ped)}
                              className="px-3 py-2 rounded-lg border border-red-200 text-red-800 text-xs font-medium hover:bg-red-50 whitespace-nowrap">
                              {ped.status === 'PAGO' ? 'Cancelar e estornar' : 'Cancelar pendente'}
                            </button>
                          )}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                          <p className="text-[11px] text-stone-500">
                          {ped.itens.reduce((total, item) => total + item.quantidade, 0)} peça(s)
                          </p>
                          <button
                          type="button"
                          aria-expanded={pedidoExpandidoId === ped.id}
                          onClick={() =>
                            setPedidoExpandidoId((atual) => (atual === ped.id ? null : ped.id))
                          }
                          className="text-xs font-medium text-stone-700 underline underline-offset-2"
                          >
                          {pedidoExpandidoId === ped.id ? 'Ocultar detalhes' : 'Consultar detalhes'}
                          </button>
                        </div>
                        {pedidoExpandidoId === ped.id && (
                          <div className="mt-3 rounded-lg bg-stone-50 p-3 text-xs text-stone-600 space-y-2">
                          <p className="font-medium text-stone-800">Itens da venda</p>
                          <ul className="space-y-1">
                            {ped.itens.map((item) => (
                              <li key={item.id} className="flex justify-between gap-3">
                                <span>
                                  {item.quantidade}x {item.nomeProduto} · {item.cor}/{item.tamanho}
                                </span>
                                <span className="whitespace-nowrap">
                                  {formatarMoeda(Number(item.precoUnitario) * item.quantidade)}
                                </span>
                              </li>
                            ))}
                          </ul>
                          {ped.entregueEm && (
                            <p>
                              Entrega confirmada em{' '}
                              {new Date(ped.entregueEm).toLocaleString('pt-BR')}
                            </p>
                          )}
                          {ped.enviadoEm && <p>Enviado em {new Date(ped.enviadoEm).toLocaleString('pt-BR')} · rastreio {ped.codigoRastreio}</p>}
                          {ped.estornadoEm && <p>Estorno simulado de {formatarMoeda(ped.valorEstornado || 0)}, incluindo o frete, em {new Date(ped.estornadoEm).toLocaleString('pt-BR')}.</p>}
                          {ped.solicitacoesTroca.map((solicitacao) => (
                            <div
                              key={solicitacao.id}
                              className="border-t border-stone-200 pt-2"
                            >
                              <p className="font-medium text-amber-800">
                                {obterRotuloAcaoPosVenda(solicitacao.acaoDesejada)} · {obterRotuloStatusSolicitacao(solicitacao.status)} · protocolo {solicitacao.codigoPostagem}
                              </p>
                              <p>
                                Motivo: {solicitacao.motivo || 'não informado'}
                              </p>
                              {solicitacao.itemPedidoId && <p>{solicitacao.quantidade} un. do item #{solicitacao.itemPedidoId}{solicitacao.varianteDesejadaSku ? ` · variante desejada ${solicitacao.varianteDesejadaSku}` : ''}</p>}
                              {solicitacao.status === 'SOLICITADA' && <button type="button" onClick={() => handleReceberSolicitacao(solicitacao.id)} className="mt-2 px-3 py-1.5 rounded bg-stone-800 text-white">Registrar recebimento</button>}
                              {solicitacao.status === 'RECEBIDA' && <button type="button" onClick={() => handleConcluirSolicitacao(solicitacao.id)} className="mt-2 px-3 py-1.5 rounded bg-emerald-700 text-white">Concluir simulação</button>}
                              {solicitacao.valorReembolsado && <p>Estorno simulado (frete incluso): {formatarMoeda(solicitacao.valorReembolsado)}</p>}
                              {solicitacao.codigoVale && <p>Vale emitido: {solicitacao.codigoVale} · {formatarMoeda(solicitacao.valorVale || 0)}</p>}
                            </div>
                          ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <Paginacao
                    {...paginacao}
                    rotulo={vendasFiltradas.length === 1 ? 'venda' : 'vendas'}
                    onMudar={mudarPagina}
                  />
                  </>
                )}
              </section>
              )}
  </>;
}
