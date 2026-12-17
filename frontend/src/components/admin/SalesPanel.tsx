import { useRef, useState } from 'react';
import type { Pedido } from '../../services/api';
import type { AbaAdmin, AdminSalesModel } from '../../types/adminDashboard';
import { obterRotuloAcaoPosVenda, obterRotuloStatusSolicitacao, solicitacaoPendente } from '../../utils/orderStatus';
import { PendingRequests } from './PendingRequests';
import { Paginacao } from '../ui/Paginacao';

interface SalesPanelProps {
  abaAdmin: AbaAdmin;
  model: AdminSalesModel;
}

const ROTULO_STATUS: Record<string, string> = {
  PENDENTE_PAGAMENTO: 'Pagamento pendente',
  PAGO: 'Pago · aguardando envio',
  ENVIADO: 'Enviado',
  ENTREGUE: 'Entrega confirmada',
  TROCA_SOLICITADA: 'Troca solicitada',
  DEVOLUCAO_SOLICITADA: 'Devolução solicitada',
  CANCELADO: 'Pedido cancelado',
  REEMBOLSADO: 'Reembolso concluído',
  TROCA_CONCLUIDA: 'Troca concluída',
  VALE_EMITIDO: 'Vale emitido',
};

function classeStatus(status: string) {
  if (status === 'ENTREGUE' || status === 'TROCA_CONCLUIDA') return 'bg-emerald-100 text-emerald-800';
  if (['PENDENTE_PAGAMENTO', 'TROCA_SOLICITADA', 'DEVOLUCAO_SOLICITADA'].includes(status)) return 'bg-amber-100 text-amber-800';
  if (['CANCELADO', 'REEMBOLSADO', 'VALE_EMITIDO'].includes(status)) return 'bg-stone-100 text-stone-600';
  return 'bg-sky-100 text-sky-800';
}

/** O que o lojista precisa fazer nesta venda, para destacar na linha fechada. */
function acaoPendente(pedido: Pedido): string | null {
  if (pedido.status === 'PAGO') return 'Registrar envio';
  if (pedido.status === 'ENVIADO') return 'Confirmar entrega';
  if (pedido.solicitacoesTroca.some((s) => solicitacaoPendente(s.status))) return 'Troca/devolução';
  return null;
}

const dataCurta = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });

export function SalesPanel({ abaAdmin, model }: SalesPanelProps) {
  const {
    produtos,
    paginaVendas,
    resumoVendas,
    irParaPagina,
    carregandoVendas,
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

  const atualizarVendas = async () => {
    setAtualizando(true);
    try {
      await carregarDados();
    } finally {
      setAtualizando(false);
    }
  };

  const mudarPagina = (pagina: number) => {
    irParaPagina(pagina);
    setPedidoExpandidoId(null);
    topoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filtrosAtivos =
    buscaVenda.trim() !== '' || filtroStatusVendas !== 'TODOS' || dataInicialVendas !== '' || dataFinalVendas !== '';
  const inicio = paginaVendas ? (paginaVendas.pagina - 1) * paginaVendas.porPagina : 0;

  return <>
              {abaAdmin === 'vendas' && (
              <section ref={topoRef} className="bg-white p-6 rounded-xl border border-stone-200 scroll-mt-4">
                <div className="flex flex-col gap-3 mb-5">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-medium">Histórico de Vendas</h2>
                      <p className="text-xs text-stone-500 mt-1">
                        {paginaVendas
                          ? `${paginaVendas.total} de ${resumoVendas.totalPedidos} ${resumoVendas.totalPedidos === 1 ? 'venda' : 'vendas'}`
                          : 'Carregando vendas...'}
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
                  pedidos={resumoVendas.pendentes}
                  produtos={produtos}
                  handleReceberSolicitacao={handleReceberSolicitacao}
                  handleConcluirSolicitacao={handleConcluirSolicitacao}
                />
                {erroHistoricoVendas && (
                  <div className="mb-4 flex flex-col items-start gap-2 rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
                    <p>Não foi possível carregar o histórico: {erroHistoricoVendas}</p>
                    <button
                      type="button"
                      onClick={atualizarVendas}
                      className="font-medium underline underline-offset-2"
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}
                {!paginaVendas ? (
                  !erroHistoricoVendas && <p className="text-sm text-stone-500">Carregando vendas...</p>
                ) : paginaVendas.total === 0 ? (
                  <p className="rounded-lg bg-stone-50 p-4 text-sm text-stone-500">
                    {filtrosAtivos
                      ? 'Nenhuma venda corresponde aos filtros selecionados.'
                      : 'Nenhuma venda registrada ainda.'}
                  </p>
                ) : (
                  <>
                  <div
                    aria-busy={carregandoVendas}
                    className={`divide-y divide-stone-200 rounded-xl border border-stone-200 transition-opacity ${
                      carregandoVendas ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="hidden md:grid grid-cols-[5rem_1fr_6rem_12rem_7rem_1.25rem] gap-3 px-4 py-2 text-[11px] uppercase tracking-wider text-stone-500 bg-stone-50 rounded-t-xl">
                      <span>Venda</span>
                      <span>Cliente</span>
                      <span>Data</span>
                      <span>Status</span>
                      <span className="text-right">Valor</span>
                      <span />
                    </div>
                    {paginaVendas.itens.map((ped) => {
                      const aberto = pedidoExpandidoId === ped.id;
                      const acao = acaoPendente(ped);
                      const rotulo = ROTULO_STATUS[ped.status] ?? ped.status;
                      return (
                      <div key={ped.id} className={aberto ? 'bg-stone-50/70' : ''}>
                        <button
                          type="button"
                          aria-expanded={aberto}
                          onClick={() => setPedidoExpandidoId((atual) => (atual === ped.id ? null : ped.id))}
                          className="w-full text-left px-4 py-3 hover:bg-stone-50 transition grid grid-cols-[1fr_auto] md:grid-cols-[5rem_1fr_6rem_12rem_7rem_1.25rem] gap-x-3 gap-y-1 items-center"
                        >
                          <span className="font-semibold text-sm md:order-none">
                            #{ped.id}
                            <span className="md:hidden font-normal text-stone-700"> · {ped.clienteNome}</span>
                          </span>
                          <strong className="md:hidden text-sm text-right whitespace-nowrap">{formatarMoeda(ped.valorTotal)}</strong>
                          <span className="hidden md:block min-w-0">
                            <span className="block text-sm text-stone-800 truncate">{ped.clienteNome}</span>
                            <span className="block text-xs text-stone-500 truncate">{ped.clienteEmail}</span>
                          </span>
                          <span className="hidden md:block text-xs text-stone-600">{dataCurta(ped.criadoEm)}</span>
                          <span className="flex flex-wrap items-center gap-1.5 col-span-1">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${classeStatus(ped.status)}`}>
                              {rotulo}
                            </span>
                            {acao && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-amber-300 text-amber-800">
                                {acao}
                              </span>
                            )}
                          </span>
                          <span className="md:hidden text-xs text-stone-500 text-right">{dataCurta(ped.criadoEm)}</span>
                          <strong className="hidden md:block text-sm text-right whitespace-nowrap">{formatarMoeda(ped.valorTotal)}</strong>
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            className={`hidden md:block w-4 h-4 text-stone-400 transition-transform ${aberto ? 'rotate-90 text-amber-800' : ''}`}
                          >
                            <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>

                        {aberto && (
                          <div className="px-4 pb-4 space-y-3 text-xs text-stone-600">
                            <p className="md:hidden">{ped.clienteEmail}</p>
                            <p>
                              {new Date(ped.criadoEm).toLocaleString('pt-BR')} · {ped.metodoPagamento}
                              {ped.codigoRastreio && <> · rastreio {ped.codigoRastreio}</>}
                            </p>
                            {(ped.status === 'PAGO' || ped.status === 'ENVIADO' || ped.status === 'PENDENTE_PAGAMENTO') && (
                              <div className="flex flex-wrap items-center gap-2">
                                {ped.status === 'PAGO' && (
                                  <>
                                    <input aria-label={`Código de rastreio do pedido ${ped.id}`} placeholder="Código de rastreio"
                                      value={codigosRastreio[ped.id] || ''} onChange={(evento) => setCodigoRastreio(ped.id, evento.target.value)}
                                      className="w-40 px-2 py-2 border border-stone-300 rounded-lg text-xs bg-white" />
                                    <button type="button" onClick={() => handleMarcarEnviado(ped.id)} disabled={pedidoEnviandoId !== null}
                                      className="px-3 py-2 rounded-lg bg-sky-700 text-white text-xs font-medium hover:bg-sky-800 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60">
                                      {pedidoEnviandoId === ped.id ? 'Registrando...' : 'Registrar envio'}
                                    </button>
                                  </>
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
                                    className="px-3 py-2 rounded-lg border border-red-200 bg-white text-red-800 text-xs font-medium hover:bg-red-50 whitespace-nowrap">
                                    {ped.status === 'PAGO' ? 'Cancelar e estornar' : 'Cancelar pendente'}
                                  </button>
                                )}
                              </div>
                            )}
                            <div className="rounded-lg bg-white border border-stone-200 p-3 space-y-2">
                              <p className="font-medium text-stone-800">
                                Itens da venda ({ped.itens.reduce((total, item) => total + item.quantidade, 0)} peça(s))
                              </p>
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
                              {ped.enviadoEm && <p>Enviado em {new Date(ped.enviadoEm).toLocaleString('pt-BR')} · rastreio {ped.codigoRastreio}</p>}
                              {ped.entregueEm && <p>Entrega confirmada em {new Date(ped.entregueEm).toLocaleString('pt-BR')}</p>}
                              {ped.estornadoEm && <p>Estorno simulado de {formatarMoeda(ped.valorEstornado || 0)}, incluindo o frete, em {new Date(ped.estornadoEm).toLocaleString('pt-BR')}.</p>}
                              {ped.solicitacoesTroca.map((solicitacao) => (
                                <div key={solicitacao.id} className="border-t border-stone-200 pt-2">
                                  <p className="font-medium text-amber-800">
                                    {obterRotuloAcaoPosVenda(solicitacao.acaoDesejada)} · {obterRotuloStatusSolicitacao(solicitacao.status)} · protocolo {solicitacao.codigoPostagem}
                                  </p>
                                  <p>Motivo: {solicitacao.motivo || 'não informado'}</p>
                                  {solicitacao.itemPedidoId && <p>{solicitacao.quantidade} un. do item #{solicitacao.itemPedidoId}{solicitacao.varianteDesejadaSku ? ` · variante desejada ${solicitacao.varianteDesejadaSku}` : ''}</p>}
                                  {solicitacao.status === 'SOLICITADA' && <button type="button" onClick={() => handleReceberSolicitacao(solicitacao.id)} className="mt-2 px-3 py-1.5 rounded bg-stone-800 text-white">Registrar recebimento</button>}
                                  {solicitacao.status === 'RECEBIDA' && <button type="button" onClick={() => handleConcluirSolicitacao(solicitacao.id)} className="mt-2 px-3 py-1.5 rounded bg-emerald-700 text-white">Concluir simulação</button>}
                                  {solicitacao.valorReembolsado && <p>Estorno simulado (frete incluso): {formatarMoeda(solicitacao.valorReembolsado)}</p>}
                                  {solicitacao.codigoVale && <p>Vale emitido: {solicitacao.codigoVale} · {formatarMoeda(solicitacao.valorVale || 0)}</p>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      );
                    })}
                  </div>
                  <Paginacao
                    pagina={paginaVendas.pagina}
                    totalPaginas={paginaVendas.totalPaginas}
                    inicio={inicio}
                    fim={inicio + paginaVendas.itens.length}
                    totalItens={paginaVendas.total}
                    rotulo={paginaVendas.total === 1 ? 'venda' : 'vendas'}
                    onMudar={mudarPagina}
                  />
                  </>
                )}
              </section>
              )}
  </>;
}
