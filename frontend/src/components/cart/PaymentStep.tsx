import type { StorefrontState } from '../../types/storefront';
import { formatarMoeda } from '../../utils/display';

type PaymentStepProps = Pick<StorefrontState, 'checkoutAberto' | 'pedidoParaPagamento' | 'erroPagamento' | 'confirmarPagamentoSimulado' | 'confirmandoPagamento' | 'cancelarPedidoPendente' | 'processandoPedido'>;

/** Pagamento simulado do pedido criado (estoque reservado por 30 minutos). */
export function PaymentStep({ checkoutAberto, pedidoParaPagamento, erroPagamento, confirmarPagamentoSimulado, confirmandoPagamento, cancelarPedidoPendente, processandoPedido }: PaymentStepProps) {
  return (
    <>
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
    </>
  );
}
