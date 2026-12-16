import type { StorefrontState } from '../../types/storefront';
import { formatarMoeda } from '../../utils/display';

type OrderReviewProps = Pick<StorefrontState, 'checkoutAberto' | 'revisandoPedido' | 'pedidoParaPagamento' | 'sacola' | 'clienteNome' | 'clienteEmail' | 'enderecoEntrega' | 'metodoPagamento' | 'subtotalSacola' | 'freteSacola' | 'totalSacola' | 'editarDadosCheckout' | 'criarPedidoParaPagamento' | 'processandoPedido'>;

/** Revisão do pedido antes de registrá-lo. */
export function OrderReview({ checkoutAberto, revisandoPedido, pedidoParaPagamento, sacola, clienteNome, clienteEmail, enderecoEntrega, metodoPagamento, subtotalSacola, freteSacola, totalSacola, editarDadosCheckout, criarPedidoParaPagamento, processandoPedido }: OrderReviewProps) {
  return (
    <>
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
          <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-3">O frete é calculado pela UF de destino, com envio a partir de Maceió/AL, e o valor mostrado aqui é o mesmo cobrado no pedido. Por ser uma simulação acadêmica, nenhuma transportadora é consultada.</p>
          <button type="button" onClick={editarDadosCheckout} className="w-full py-2 border border-stone-300 rounded-lg text-xs uppercase tracking-widest">Voltar e corrigir dados</button>
          <button type="button" onClick={() => void criarPedidoParaPagamento()} disabled={processandoPedido} className="w-full py-3 bg-emerald-800 text-white rounded-lg text-xs uppercase tracking-widest font-medium disabled:bg-stone-400">
            {processandoPedido ? 'Criando pedido...' : 'Confirmar dados e continuar ao pagamento'}
          </button>
        </section>
      )}
    </>
  );
}
