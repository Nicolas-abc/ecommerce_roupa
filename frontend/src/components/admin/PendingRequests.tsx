import type { Pedido, Produto } from '../../services/api';
import {
  obterRotuloAcaoPosVenda,
  obterRotuloStatusSolicitacao,
  solicitacaoPendente,
} from '../../utils/orderStatus';

interface PendingRequestsProps {
  pedidos: Pedido[];
  produtos: Produto[];
  handleReceberSolicitacao: (solicitacaoId: number) => void;
  handleConcluirSolicitacao: (solicitacaoId: number) => void;
}

const TEXTO_CONCLUIR: Record<string, string> = {
  TROCA_TAMANHO: 'Concluir troca e enviar a peça nova',
  VALE_COMPRAS: 'Concluir e emitir o vale',
  ARREPENDIMENTO_REEMBOLSO: 'Concluir e registrar o estorno',
};

/** Trocas e devoluções que ainda esperam uma ação do lojista, no topo do painel de vendas. */
export function PendingRequests({
  pedidos,
  produtos,
  handleReceberSolicitacao,
  handleConcluirSolicitacao,
}: PendingRequestsProps) {
  const pendentes = pedidos.flatMap((pedido) =>
    pedido.solicitacoesTroca
      .filter((solicitacao) => solicitacaoPendente(solicitacao.status))
      .map((solicitacao) => ({ pedido, solicitacao }))
  );

  if (pendentes.length === 0) return null;

  const descreverSku = (sku: string) => {
    for (const produto of produtos) {
      const variante = produto.variantes.find((item) => item.sku === sku);
      if (variante) return `${produto.nome} · ${variante.cor}/${variante.tamanho}`;
    }
    return sku;
  };

  return (
    <section
      aria-label="Trocas e devoluções pendentes"
      className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4"
    >
      <h3 className="text-sm font-semibold text-amber-900">
        Trocas e devoluções pendentes ({pendentes.length})
      </h3>
      <p className="mt-1 text-xs text-amber-800">
        Quando o produto devolvido chegar, registre o recebimento. Depois conclua para atualizar o estoque, emitir o vale ou o estorno.
      </p>
      <ul className="mt-3 space-y-3">
        {pendentes.map(({ pedido, solicitacao }) => {
          const item = pedido.itens.find((pedidoItem) => pedidoItem.id === solicitacao.itemPedidoId);
          return (
            <li key={solicitacao.id} className="rounded-lg border border-amber-200 bg-white p-3 text-xs text-stone-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-stone-900">
                  Venda #{pedido.id} · {obterRotuloAcaoPosVenda(solicitacao.acaoDesejada)}
                </p>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  {obterRotuloStatusSolicitacao(solicitacao.status)}
                </span>
              </div>
              <p className="mt-1">{pedido.clienteNome} · {pedido.clienteEmail}</p>
              {item ? (
                <p className="mt-1">
                  Devolve: {solicitacao.quantidade}× {item.nomeProduto} · {item.cor}/{item.tamanho}
                  {solicitacao.varianteDesejadaSku && <> → Quer: {descreverSku(solicitacao.varianteDesejadaSku)}</>}
                </p>
              ) : (
                <p className="mt-1">Devolve o pedido inteiro.</p>
              )}
              {solicitacao.motivo && <p className="mt-1 text-stone-500">Motivo: {solicitacao.motivo}</p>}
              <p className="mt-1 text-stone-500">Protocolo de postagem: {solicitacao.codigoPostagem}</p>
              {solicitacao.status === 'SOLICITADA' && (
                <button
                  type="button"
                  onClick={() => handleReceberSolicitacao(solicitacao.id)}
                  className="mt-2 rounded bg-stone-800 px-3 py-2 text-white"
                >
                  Registrar recebimento do produto
                </button>
              )}
              {solicitacao.status === 'RECEBIDA' && (
                <button
                  type="button"
                  onClick={() => handleConcluirSolicitacao(solicitacao.id)}
                  className="mt-2 rounded bg-emerald-700 px-3 py-2 text-white"
                >
                  {TEXTO_CONCLUIR[solicitacao.acaoDesejada] ?? 'Concluir solicitação'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
