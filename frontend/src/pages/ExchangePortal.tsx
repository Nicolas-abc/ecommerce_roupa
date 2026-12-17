import type { Dispatch, FormEventHandler, SetStateAction } from 'react';
import type { PedidoAcompanhamento } from '../services/api';
import type { OpcaoTroca } from '../hooks/useExchangePortal';
import { obterRotuloStatusPedido } from '../utils/orderStatus';

interface ExchangePortalProps {
  abaAtiva: 'vitrine' | 'trocas' | 'admin';
  handleSolicitarTroca: FormEventHandler<HTMLFormElement>;
  trocaPedidoId: string;
  setTrocaPedidoId: Dispatch<SetStateAction<string>>;
  trocaEmail: string;
  setTrocaEmail: Dispatch<SetStateAction<string>>;
  trocaAcao: string;
  setTrocaAcao: Dispatch<SetStateAction<string>>;
  trocaMotivo: string;
  setTrocaMotivo: Dispatch<SetStateAction<string>>;
  protocoloTroca: string | null;
  pedidoTroca: PedidoAcompanhamento | null;
  buscarPedidoParaPosVenda: () => Promise<void>;
  buscandoPedidoTroca: boolean;
  itemPedidoId: number | null;
  setItemPedidoId: Dispatch<SetStateAction<number | null>>;
  quantidadeDevolvida: number;
  setQuantidadeDevolvida: Dispatch<SetStateAction<number>>;
  varianteDesejadaSku: string;
  setVarianteDesejadaSku: Dispatch<SetStateAction<string>>;
  opcoesTroca: OpcaoTroca[];
}

export function ExchangePortal(props: ExchangePortalProps) {
  const {
    abaAtiva, handleSolicitarTroca, trocaPedidoId, setTrocaPedidoId,
    trocaEmail, setTrocaEmail, trocaAcao, setTrocaAcao, trocaMotivo,
    setTrocaMotivo, protocoloTroca, pedidoTroca, buscarPedidoParaPosVenda,
    buscandoPedidoTroca, itemPedidoId, setItemPedidoId, quantidadeDevolvida, setQuantidadeDevolvida, varianteDesejadaSku,
    setVarianteDesejadaSku, opcoesTroca,
  } = props;
  const opcaoArrependimento = trocaAcao === 'ARREPENDIMENTO_REEMBOLSO';

  return <>
    {abaAtiva === 'trocas' && (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8">
          <span className="text-xs uppercase tracking-[0.2em] text-stone-400">Pós-venda acadêmico</span>
          <h1 className="text-2xl font-light mt-1 mb-2">Troca ou devolução</h1>
          <p className="text-sm text-stone-600 mb-3">
            <strong>Arrependimento (Art. 49):</strong> em compra online, solicite a devolução integral em até 7 dias do recebimento. Não precisa informar motivo; a simulação inclui o frete pago.
          </p>
          <p className="text-sm text-stone-600 mb-6">
            <strong>Troca pela mesma peça, outra de mesmo valor ou vale:</strong> são opções da política simulada da loja, também limitadas a 7 dias neste projeto.
          </p>

          <form onSubmit={handleSolicitarTroca} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">Número do pedido</label>
              <input type="number" min="1" required placeholder="Ex: 1" value={trocaPedidoId}
                onChange={(e) => setTrocaPedidoId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">E-mail usado na compra</label>
              <input type="email" required value={trocaEmail} onChange={(e) => setTrocaEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm" />
            </div>
            <button type="button" onClick={() => void buscarPedidoParaPosVenda()} disabled={buscandoPedidoTroca}
              className="w-full py-3 rounded-lg bg-amber-800 text-white text-xs uppercase tracking-widest font-medium shadow-sm hover:bg-amber-900 active:scale-[0.98] transition disabled:opacity-60 disabled:active:scale-100">
              {buscandoPedidoTroca ? 'Buscando pedido...' : 'Localizar pedido e seus itens'}
            </button>

            {pedidoTroca && (
              <section className="space-y-4 border-t border-stone-200 pt-4">
                <p className="text-sm">Pedido #{pedidoTroca.id}: <strong>{obterRotuloStatusPedido(pedidoTroca.status)}</strong></p>
                {pedidoTroca.status !== 'ENTREGUE' ? (
                  <p className="text-sm text-amber-800 bg-amber-50 rounded-lg p-3">A solicitação fica disponível depois que a entrega for registrada.</p>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">O que você deseja?</label>
                      <select value={trocaAcao} onChange={(e) => {
                        setTrocaAcao(e.target.value);
                        setItemPedidoId(null);
                        setQuantidadeDevolvida(1);
                        setVarianteDesejadaSku('');
                      }} className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm bg-white">
                        <option value="TROCA_TAMANHO">Trocar um item pela mesma peça ou outra de mesmo valor (política da loja)</option>
                        <option value="VALE_COMPRAS">Devolver um item por vale da loja</option>
                        <option value="ARREPENDIMENTO_REEMBOLSO">Devolver o pedido inteiro e receber estorno (Art. 49)</option>
                      </select>
                    </div>

                    {!opcaoArrependimento && (
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">Qual item deseja devolver?</label>
                        <select required value={itemPedidoId ?? ''} onChange={(e) => {
                          setItemPedidoId(e.target.value ? Number(e.target.value) : null);
                          setQuantidadeDevolvida(1);
                          setVarianteDesejadaSku('');
                        }} className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm bg-white">
                          <option value="">Selecione um item</option>
                          {pedidoTroca.itens.map((item) => (
                            <option key={item.id} value={item.id}>{item.nomeProduto} · {item.cor}/{item.tamanho} · {item.quantidade} un.</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {!opcaoArrependimento && itemPedidoId && (
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">Quantidade que será devolvida</label>
                        <select required value={quantidadeDevolvida} onChange={(e) => setQuantidadeDevolvida(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm bg-white">
                          {Array.from({ length: pedidoTroca.itens.find((item) => item.id === itemPedidoId)?.quantidade ?? 1 }, (_, indice) => indice + 1).map((quantidade) => (
                            <option key={quantidade} value={quantidade}>{quantidade}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {trocaAcao === 'TROCA_TAMANHO' && itemPedidoId && (
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">Trocar por</label>
                        <select required value={varianteDesejadaSku} onChange={(e) => setVarianteDesejadaSku(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm bg-white">
                          <option value="">Selecione o produto, a cor e o tamanho</option>
                          {opcoesTroca.map((opcao) => (
                            <option key={opcao.sku} value={opcao.sku}>{opcao.rotulo}</option>
                          ))}
                        </select>
                        <p className="text-xs text-stone-500 mt-1">
                          {opcoesTroca.length > 0
                            ? 'Aparecem a mesma peça, outras cores e tamanhos dela e produtos com o mesmo valor pago, então não há diferença a pagar.'
                            : 'No momento não há peça disponível para troca. Você pode escolher o vale-compras.'}
                        </p>
                      </div>
                    )}

                    {!opcaoArrependimento && (
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">Motivo</label>
                        <textarea required minLength={10} rows={3} placeholder="Explique o que aconteceu (mínimo 10 caracteres)."
                          value={trocaMotivo} onChange={(e) => setTrocaMotivo(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm" />
                      </div>
                    )}

                    {opcaoArrependimento && (
                      <p className="text-xs text-stone-600 bg-stone-50 rounded-lg p-3">
                        O lojista registra o recebimento e conclui um estorno simulado do total pago, incluindo o frete. Nenhum dinheiro real é movimentado.
                      </p>
                    )}

                    <button type="submit" className="w-full py-3 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-stone-800">
                      Registrar solicitação
                    </button>
                  </>
                )}
              </section>
            )}
          </form>

          {protocoloTroca && (
            <div className="mt-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
              <p className="text-xs uppercase tracking-wider font-semibold">Solicitação registrada</p>
              <p className="text-sm mt-1">Código de postagem reversa simulado:</p>
              <p className="mt-2 font-mono text-lg font-bold tracking-wider bg-white px-3 py-2 rounded border border-emerald-300 inline-block">{protocoloTroca}</p>
            </div>
          )}
        </div>
      </main>
    )}
  </>;
}
