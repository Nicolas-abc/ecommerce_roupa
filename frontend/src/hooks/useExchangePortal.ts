import { useState, type FormEvent } from 'react';
import { api, type PedidoAcompanhamento, type Produto } from '../services/api';

export interface OpcaoTroca {
  sku: string;
  rotulo: string;
}

interface UseExchangePortalOptions {
  produtos: Produto[];
  avisar: (tipo: 'ok' | 'erro', texto: string) => void;
  carregarDados: () => Promise<void>;
}

export function useExchangePortal({ produtos, avisar, carregarDados }: UseExchangePortalOptions) {
  const [trocaPedidoId, setTrocaPedidoId] = useState('');
  const [trocaEmail, setTrocaEmail] = useState('');
  const [trocaAcao, setTrocaAcao] = useState('TROCA_TAMANHO');
  const [trocaMotivo, setTrocaMotivo] = useState('');
  const [pedidoTroca, setPedidoTroca] = useState<PedidoAcompanhamento | null>(null);
  const [itemPedidoId, setItemPedidoId] = useState<number | null>(null);
  const [quantidadeDevolvida, setQuantidadeDevolvida] = useState(1);
  const [varianteDesejadaSku, setVarianteDesejadaSku] = useState('');
  const [buscandoPedidoTroca, setBuscandoPedidoTroca] = useState(false);
  const [protocoloTroca, setProtocoloTroca] = useState<string | null>(null);

  const buscarPedidoParaPosVenda = async () => {
    if (!trocaPedidoId || !trocaEmail.trim()) {
      avisar('erro', 'Informe o número do pedido e o e-mail da compra.');
      return;
    }
    setBuscandoPedidoTroca(true);
    setPedidoTroca(null);
    setProtocoloTroca(null);
    try {
      const pedido = await api.consultarAcompanhamento({
        pedidoId: Number(trocaPedidoId),
        clienteEmail: trocaEmail.trim(),
      });
      setPedidoTroca(pedido);
      setItemPedidoId(null);
      setVarianteDesejadaSku('');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível localizar o pedido.');
    } finally {
      setBuscandoPedidoTroca(false);
    }
  };

  const handleSolicitarTroca = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!pedidoTroca) return;
    const dados = {
      pedidoId: pedidoTroca.id,
      clienteEmail: trocaEmail,
      motivo: trocaMotivo,
      acaoDesejada: trocaAcao,
      ...(trocaAcao !== 'ARREPENDIMENTO_REEMBOLSO' && itemPedidoId ? { itemPedidoId } : {}),
      ...(trocaAcao !== 'ARREPENDIMENTO_REEMBOLSO' && itemPedidoId ? { quantidade: quantidadeDevolvida } : {}),
      ...(trocaAcao === 'TROCA_TAMANHO' && varianteDesejadaSku ? { varianteDesejadaSku } : {}),
    };
    try {
      const solicitacao = await api.solicitarTroca(dados);
      setProtocoloTroca(solicitacao.codigoPostagem);
      setTrocaMotivo('');
      setPedidoTroca(null);
      await carregarDados();
      avisar('ok', 'Solicitação registrada. Você pode acompanhar as próximas etapas pelo pedido.');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível registrar a solicitação.');
    }
  };

  const itemSelecionado = pedidoTroca?.itens.find((item) => item.id === itemPedidoId);
  // A troca pode ser por qualquer produto da vitrine com o mesmo valor unitário pago
  // pelo item devolvido (o backend confere a mesma regra ao registrar a solicitação).
  const precoPagoCentavos = itemSelecionado ? Math.round(Number(itemSelecionado.precoUnitario) * 100) : null;
  const opcoesTroca: OpcaoTroca[] = precoPagoCentavos === null
    ? []
    : produtos
        .filter((produto) => Math.round(Number(produto.precoBase) * 100) === precoPagoCentavos)
        .flatMap((produto) =>
          produto.variantes
            .filter((variante) => variante.quantidadeEstoque > 0 && variante.sku !== itemSelecionado?.varianteSku)
            .map((variante) => ({
              sku: variante.sku,
              rotulo: `${produto.nome} · ${variante.cor} · Tam. ${variante.tamanho} (${variante.quantidadeEstoque} disponíveis)`,
            }))
        );

  return {
    trocaPedidoId,
    setTrocaPedidoId,
    trocaAcao,
    setTrocaAcao,
    trocaMotivo,
    setTrocaMotivo,
    protocoloTroca,
    handleSolicitarTroca,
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
    opcoesTroca,
  };
}
