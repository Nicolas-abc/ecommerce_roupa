import { useEffect, useState, type FormEvent } from 'react';
import { api, type PedidoAcompanhamento } from '../services/api';
import { obterRotuloStatusPedido } from '../utils/orderStatus';

export function useOrderTracking(ativo: boolean) {
  const [pedidoId, setPedidoId] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');
  const [emailConsultado, setEmailConsultado] = useState('');
  const [pedido, setPedido] = useState<PedidoAcompanhamento | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoAtualizacao, setAvisoAtualizacao] = useState<string | null>(null);
  const [processandoAcao, setProcessandoAcao] = useState(false);

  const consultarPedido = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setCarregando(true);
    setErro(null);
    setAvisoAtualizacao(null);
    setPedido(null);
    setEmailConsultado('');

    try {
      const resultado = await api.consultarAcompanhamento({
        pedidoId: Number(pedidoId),
        clienteEmail: clienteEmail.trim(),
      });
      setPedido(resultado);
      setEmailConsultado(clienteEmail.trim());
    } catch (erroConsulta: unknown) {
      setErro(
        erroConsulta instanceof Error
          ? erroConsulta.message
          : 'Não foi possível consultar o pedido.'
      );
    } finally {
      setCarregando(false);
    }
  };

  const continuarPagamento = async () => {
    if (!pedido || pedido.status !== 'PENDENTE_PAGAMENTO' || !emailConsultado) return;
    setProcessandoAcao(true);
    setErro(null);
    try {
      const pedidoPago = await api.confirmarPagamentoSimulado(pedido.id, emailConsultado);
      setPedido((atual) => atual?.id === pedido.id ? {
        ...atual,
        status: pedidoPago.status,
        pagoEm: pedidoPago.pagoEm ?? null,
      } : atual);
      setAvisoAtualizacao('Pagamento aprovado na simulação. Nenhuma cobrança real foi feita.');
    } catch (erroAcao: unknown) {
      const mensagem = erroAcao instanceof Error ? erroAcao.message : 'Não foi possível aprovar o pagamento.';
      setErro(mensagem.toLowerCase().includes('estoque')
        ? `${mensagem} O pedido continua pendente e nenhuma unidade foi retirada do estoque. Você pode cancelá-lo para refazer a compra.`
        : mensagem);
    } finally {
      setProcessandoAcao(false);
    }
  };

  const cancelarPedidoPendente = async () => {
    if (!pedido || !['PENDENTE_PAGAMENTO', 'PAGO'].includes(pedido.status) || !emailConsultado) return;
    setProcessandoAcao(true);
    setErro(null);
    try {
      const pedidoCancelado = await api.cancelarPedidoCliente(pedido.id, emailConsultado);
      setPedido((atual) => atual?.id === pedido.id ? {
        ...atual,
        status: pedidoCancelado.status,
        canceladoEm: pedidoCancelado.canceladoEm ?? new Date().toISOString(),
        estornadoEm: pedidoCancelado.estornadoEm ?? null,
        valorEstornado: pedidoCancelado.valorEstornado === null || pedidoCancelado.valorEstornado === undefined
          ? null
          : Number(pedidoCancelado.valorEstornado),
      } : atual);
      setAvisoAtualizacao(pedidoCancelado.estornadoEm
        ? `Pedido cancelado. Estorno simulado de ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(pedidoCancelado.valorEstornado))}, incluindo o frete.`
        : 'Pedido pendente cancelado e estoque liberado. Nenhum pagamento foi realizado.');
    } catch (erroAcao: unknown) {
      setErro(erroAcao instanceof Error ? erroAcao.message : 'Não foi possível cancelar o pedido.');
    } finally {
      setProcessandoAcao(false);
    }
  };

  const confirmarRecebimento = async () => {
    if (!pedido || pedido.status !== 'ENTREGUE' || !emailConsultado || pedido.recebimentoConfirmadoEm) return;
    setProcessandoAcao(true);
    setErro(null);
    try {
      const pedidoAtualizado = await api.confirmarRecebimentoPedido(pedido.id, emailConsultado);
      setPedido((atual) => atual?.id === pedido.id ? {
        ...atual,
        recebimentoConfirmadoEm: pedidoAtualizado.recebimentoConfirmadoEm ?? new Date().toISOString(),
      } : atual);
      setAvisoAtualizacao('Recebimento confirmado. Obrigado por comprar no Atelier Moda!');
    } catch (erroAcao: unknown) {
      setErro(erroAcao instanceof Error ? erroAcao.message : 'Não foi possível confirmar o recebimento.');
    } finally {
      setProcessandoAcao(false);
    }
  };

  const pedidoIdAtual = pedido?.id;
  const statusAtual = pedido?.status;

  useEffect(() => {
    if (!ativo || pedidoIdAtual === undefined || !emailConsultado) return;

    let consultaAtiva = true;
    const verificarAtualizacao = async () => {
      try {
        const pedidoAtualizado = await api.consultarAcompanhamento({
          pedidoId: pedidoIdAtual,
          clienteEmail: emailConsultado,
        });

        if (!consultaAtiva) return;
        if (pedidoAtualizado.status !== statusAtual) {
          setAvisoAtualizacao(
            `Atualização automática: ${obterRotuloStatusPedido(pedidoAtualizado.status)}.`
          );
        }
        setPedido(pedidoAtualizado);
      } catch {
        // Mantém o último status carregado se a API ficar indisponível por um momento.
      }
    };

    const intervalo = window.setInterval(() => void verificarAtualizacao(), 10000);
    return () => {
      consultaAtiva = false;
      window.clearInterval(intervalo);
    };
  }, [ativo, pedidoIdAtual, statusAtual, emailConsultado]);

  return {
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
  };
}
