import type { FormEventHandler } from 'react';
import type { PedidoAcompanhamento } from '../services/api';
import { formatarMoeda } from '../utils/display';
import { obterRotuloAcaoPosVenda, obterRotuloStatusPedido, obterRotuloStatusSolicitacao } from '../utils/orderStatus';

interface OrderTrackingPageProps {
  onClose: () => void;
  pedidoId: string;
  setPedidoId: (valor: string) => void;
  clienteEmail: string;
  setClienteEmail: (valor: string) => void;
  pedido: PedidoAcompanhamento | null;
  carregando: boolean;
  erro: string | null;
  avisoAtualizacao: string | null;
  processandoAcao: boolean;
  consultarPedido: FormEventHandler<HTMLFormElement>;
  continuarPagamento: () => Promise<void>;
  cancelarPedidoPendente: () => Promise<void>;
  confirmarRecebimento: () => Promise<void>;
}

function formatarData(data: string): string {
  return new Date(data).toLocaleString('pt-BR');
}

export function OrderTrackingPage({
  onClose,
  pedidoId,
  setPedidoId,
  clienteEmail,
  setClienteEmail,
  pedido,
  carregando,
  erro,
  avisoAtualizacao,
  processandoAcao,
  consultarPedido,
  continuarPagamento,
  cancelarPedidoPendente,
  confirmarRecebimento,
}: OrderTrackingPageProps) {
  const possuiEnderecoRegistrado = Boolean(pedido?.enderecoEntrega.cep);
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="acompanhamento-titulo"
        className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-xl"
      >
        <div className="flex justify-between items-start gap-4 mb-5">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-stone-400">
              Área do cliente
            </span>
            <h2 id="acompanhamento-titulo" className="text-2xl font-light mt-1">
              Acompanhar pedido
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar acompanhamento do pedido"
            className="p-3 -m-3 text-xl text-stone-400 hover:text-stone-900"
          >
            ×
          </button>
        </div>

        <p className="text-sm text-stone-600 mb-5">
          Informe o número do pedido e o e-mail usado na compra. Não é necessário criar uma conta.
        </p>

        <form onSubmit={consultarPedido} className="space-y-3">
          <div>
            <label htmlFor="pedido-consulta" className="block text-xs text-stone-600 mb-1">
              Número do pedido
            </label>
            <input
              id="pedido-consulta"
              type="number"
              min="1"
              required
              value={pedidoId}
              onChange={(evento) => setPedidoId(evento.target.value)}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label htmlFor="email-consulta" className="block text-xs text-stone-600 mb-1">
              E-mail usado na compra
            </label>
            <input
              id="email-consulta"
              type="email"
              required
              value={clienteEmail}
              onChange={(evento) => setClienteEmail(evento.target.value)}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={carregando}
            className="w-full py-3 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium disabled:bg-stone-400"
          >
            {carregando ? 'Consultando...' : 'Consultar pedido'}
          </button>
        </form>

        {erro && (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
            {erro}
          </p>
        )}

        {pedido && (
          <div className="mt-6 border-t border-stone-200 pt-5">
            {avisoAtualizacao && (
              <p
                role="status"
                aria-live="polite"
                className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
              >
                {avisoAtualizacao}
              </p>
            )}

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-stone-500">Pedido #{pedido.id}</p>
                {possuiEnderecoRegistrado ? (
                  <>
                    <p className="text-xs text-stone-500 mt-2">Frete: {pedido.valorFrete === 0 ? 'Grátis' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(pedido.valorFrete)}</p>
                    <p className="text-xs text-stone-500 mt-1">Entrega: {pedido.enderecoEntrega.logradouro}, {pedido.enderecoEntrega.numero}{pedido.enderecoEntrega.complemento ? `, ${pedido.enderecoEntrega.complemento}` : ''} — {pedido.enderecoEntrega.bairro}, {pedido.enderecoEntrega.cidade}/{pedido.enderecoEntrega.estado}, CEP {pedido.enderecoEntrega.cep}</p>
                  </>
                ) : (
                  <p className="text-xs text-stone-500 mt-2">Endereço e frete não foram registrados neste pedido antigo.</p>
                )}
                <h3 className="text-lg font-medium mt-1">
                  {obterRotuloStatusPedido(pedido.status)}
                </h3>
              </div>
              <p className="text-sm font-semibold">{formatarMoeda(pedido.valorTotal)}</p>
            </div>

            <p className="text-xs text-stone-500 mt-1">
              Acompanhamento atualizado automaticamente enquanto esta janela estiver aberta.
            </p>

            {pedido.status === 'PENDENTE_PAGAMENTO' && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-3">
                  O estoque está reservado por até 30 minutos. O pagamento desta tela é apenas uma simulação acadêmica.
                  {pedido.expiraEm ? ` O prazo termina em ${formatarData(pedido.expiraEm)}.` : ''}
                </p>
                <button type="button" onClick={() => void continuarPagamento()} disabled={processandoAcao}
                  className="w-full py-3 bg-emerald-800 text-white rounded-lg text-xs uppercase tracking-widest disabled:bg-stone-400">
                  {processandoAcao ? 'Processando...' : 'Retomar e aprovar pagamento simulado'}
                </button>
                <button type="button" onClick={() => void cancelarPedidoPendente()} disabled={processandoAcao}
                  className="w-full py-2 border border-stone-300 rounded-lg text-xs uppercase tracking-widest disabled:opacity-50">
                  {processandoAcao ? 'Processando...' : 'Cancelar pedido e liberar estoque'}
                </button>
              </div>
            )}
            {pedido.status === 'PAGO' && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-stone-600 bg-stone-50 rounded-lg p-3">
                  O pedido ainda não foi enviado. Se cancelar agora, o sistema registra um estorno simulado do total, incluindo o frete, e devolve as unidades ao estoque.
                </p>
                <button type="button" onClick={() => void cancelarPedidoPendente()} disabled={processandoAcao}
                  className="w-full py-2 border border-red-200 text-red-800 rounded-lg text-xs uppercase tracking-widest disabled:opacity-50">
                  {processandoAcao ? 'Processando...' : 'Cancelar e simular estorno integral'}
                </button>
              </div>
            )}
            {pedido.status === 'ENTREGUE' && !pedido.recebimentoConfirmadoEm && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-emerald-900 bg-emerald-50 rounded-lg p-3">
                  Seu pedido foi marcado como entregue. Se já recebeu o pacote, confirme abaixo. A data da entrega continua registrada separadamente.
                </p>
                <button type="button" onClick={() => void confirmarRecebimento()} disabled={processandoAcao}
                  className="w-full py-3 bg-emerald-800 text-white rounded-lg text-xs uppercase tracking-widest disabled:bg-stone-400">
                  {processandoAcao ? 'Registrando...' : 'Confirmar que recebi o pedido'}
                </button>
              </div>
            )}
            {pedido.recebimentoConfirmadoEm && (
              <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
                Você confirmou o recebimento em {formatarData(pedido.recebimentoConfirmadoEm)}.
              </p>
            )}

            <ol className="mt-5 space-y-4 border-l border-stone-200 pl-4">
              <li>
                <p className="text-sm font-medium">Pedido criado</p>
                <p className="text-xs text-stone-500">{formatarData(pedido.criadoEm)}</p>
              </li>
              {pedido.pagoEm && (
                <li>
                  <p className="text-sm font-medium">Pagamento aprovado na simulação</p>
                  <p className="text-xs text-stone-500">{formatarData(pedido.pagoEm)}</p>
                </li>
              )}
              {pedido.enviadoEm && (
                <li>
                  <p className="text-sm font-medium">Pedido enviado</p>
                  <p className="text-xs text-stone-500">{formatarData(pedido.enviadoEm)}{pedido.codigoRastreio ? ` · Rastreamento: ${pedido.codigoRastreio}` : ''}</p>
                </li>
              )}
              {pedido.canceladoEm && (
                <li>
                  <p className="text-sm font-medium">Pedido cancelado</p>
                  <p className="text-xs text-stone-500">{formatarData(pedido.canceladoEm)}</p>
                </li>
              )}
              {pedido.estornadoEm && (
                <li>
                  <p className="text-sm font-medium">Estorno simulado</p>
                  <p className="text-xs text-stone-500">{formatarData(pedido.estornadoEm)} · {pedido.valorEstornado === null ? '' : formatarMoeda(pedido.valorEstornado)} com frete incluído</p>
                </li>
              )}
              {pedido.entregueEm && (
                <li>
                  <p className="text-sm font-medium">Entrega registrada pelo lojista</p>
                  <p className="text-xs text-stone-500">{formatarData(pedido.entregueEm)}</p>
                </li>
              )}
              {pedido.recebimentoConfirmadoEm && (
                <li>
                  <p className="text-sm font-medium">Recebimento confirmado por você</p>
                  <p className="text-xs text-stone-500">{formatarData(pedido.recebimentoConfirmadoEm)}</p>
                </li>
              )}
              {pedido.solicitacoesTroca.map((solicitacao, indice) => (
                <li key={`${solicitacao.criadoEm}-${indice}`}>
                  <p className="text-sm font-medium">Pós-venda: {obterRotuloAcaoPosVenda(solicitacao.acaoDesejada)}</p>
                  <p className="text-xs text-stone-500">
                    {obterRotuloStatusSolicitacao(solicitacao.status)} · protocolo {solicitacao.codigoPostagem} · {formatarData(solicitacao.criadoEm)}
                  </p>
                  {solicitacao.codigoVale && <p className="text-xs text-stone-600">Vale: {solicitacao.codigoVale} · {formatarMoeda(solicitacao.valorVale ?? 0)}</p>}
                  {solicitacao.valorReembolsado !== null && <p className="text-xs text-stone-600">Estorno simulado, frete incluso: {formatarMoeda(solicitacao.valorReembolsado)}</p>}
                </li>
              ))}
            </ol>

            <div className="mt-5 border-t border-stone-100 pt-4">
              <p className="text-xs uppercase tracking-wider text-stone-500 mb-2">Itens</p>
              <ul className="space-y-2">
                {pedido.itens.map((item, indice) => (
                  <li
                    key={`${item.nomeProduto}-${item.cor}-${item.tamanho}-${indice}`}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <span>
                      {item.quantidade}× {item.nomeProduto} · {item.cor}/{item.tamanho}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
