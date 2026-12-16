import type { SolicitacaoTroca } from '../generated/prisma/client.js';
import { AppError } from '../errors/appError.js';
import type { NovaSolicitacaoTrocaDTO } from '../repositories/interfaces/IPedidoRepository.js';
import { emailValido, formatarReais, isObjeto, paraIdPositivo } from './regrasPedido.js';

/** Regras puras do pós-venda (troca, vale-compras e arrependimento). */

const ACOES_TROCA = ['TROCA_TAMANHO', 'VALE_COMPRAS', 'ARREPENDIMENTO_REEMBOLSO'] as const;
type AcaoTroca = NovaSolicitacaoTrocaDTO['acaoDesejada'];

/** Prazo da política de troca e do direito de arrependimento. */
export const PRAZO_POS_VENDA_DIAS = 7;
const UM_DIA_MS = 1000 * 60 * 60 * 24;

export type SolicitacaoTrocaValidada = {
  pedidoId: number;
  clienteEmail: string;
  motivo: string;
  acaoDesejada: AcaoTroca;
  itemPedidoId?: number;
  quantidade?: number;
  varianteDesejadaSku?: string;
};

function ehAcaoTroca(valor: unknown): valor is AcaoTroca {
  return typeof valor === 'string' && ACOES_TROCA.includes(valor as AcaoTroca);
}

/** Valida o corpo de uma solicitação de pós-venda (mesma ordem de checagens e mensagens de sempre). */
export function validarSolicitacaoTroca(dados: unknown): SolicitacaoTrocaValidada {
  if (!isObjeto(dados)) {
    throw new AppError('Informe um pedido válido e um motivo com pelo menos 10 caracteres.', 400);
  }

  const { pedidoId, clienteEmail, motivo, acaoDesejada, itemPedidoId, quantidade, varianteDesejadaSku } = dados;
  const id = paraIdPositivo(pedidoId);
  const motivoNormalizado = typeof motivo === 'string' ? motivo.trim() : '';
  if (id === null || !ehAcaoTroca(acaoDesejada)) {
    throw new AppError('Informe um pedido e uma opção de pós-venda válidos.', 400);
  }
  const ehArrependimento = acaoDesejada === 'ARREPENDIMENTO_REEMBOLSO';
  if (!ehArrependimento && motivoNormalizado.length < 10) {
    throw new AppError('Para troca ou vale, explique o motivo com pelo menos 10 caracteres.', 400);
  }
  if (!ehArrependimento && paraIdPositivo(itemPedidoId) === null) {
    throw new AppError('Selecione qual item do pedido deseja devolver.', 400);
  }
  if (!ehArrependimento && paraIdPositivo(quantidade) === null) {
    throw new AppError('Informe quantas unidades deseja devolver.', 400);
  }
  if (acaoDesejada === 'TROCA_TAMANHO' && (typeof varianteDesejadaSku !== 'string' || !varianteDesejadaSku.trim())) {
    throw new AppError('Selecione o produto, a cor e o tamanho desejados para a troca.', 400);
  }
  if (!emailValido(clienteEmail)) {
    throw new AppError('Informe um e-mail válido usado na compra.', 400);
  }

  return {
    pedidoId: id,
    clienteEmail,
    motivo: motivoNormalizado,
    acaoDesejada,
    ...(!ehArrependimento ? { itemPedidoId: Number(itemPedidoId) } : {}),
    ...(!ehArrependimento ? { quantidade: Number(quantidade) } : {}),
    ...(typeof varianteDesejadaSku === 'string' ? { varianteDesejadaSku: varianteDesejadaSku.trim() } : {}),
  };
}

/**
 * Confere se o pedido ainda está no prazo de pós-venda. O prazo conta da confirmação de
 * recebimento pelo cliente ou, se ela não existir, da entrega registrada pelo lojista.
 * Retorna a data de entrega para compor a solicitação.
 */
export function verificarPrazoPosVenda(
  pedido: { entregueEm: Date | null; recebimentoConfirmadoEm: Date | null },
  acaoDesejada: AcaoTroca,
  agora = Date.now()
): Date {
  if (!pedido.entregueEm) {
    throw new AppError(
      'Este pedido ainda não teve a entrega confirmada. A troca só pode ser aberta após o recebimento.',
      400
    );
  }
  const inicioPrazoPosVenda = pedido.recebimentoConfirmadoEm ?? pedido.entregueEm;
  const diasDesdeEntrega = (agora - inicioPrazoPosVenda.getTime()) / UM_DIA_MS;
  if (diasDesdeEntrega < 0) {
    throw new AppError('A data de entrega do pedido é inválida.', 409);
  }
  if (diasDesdeEntrega > PRAZO_POS_VENDA_DIAS) {
    throw new AppError(
      acaoDesejada === 'ARREPENDIMENTO_REEMBOLSO'
        ? 'O prazo de 7 dias para o direito de arrependimento expirou.'
        : 'O prazo de 7 dias da política de troca da loja expirou.',
      400
    );
  }
  return pedido.entregueEm;
}

/** Converte um valor em reais (número, string ou Decimal) para centavos inteiros. */
function paraCentavos(valor: { toString(): string } | number | string): number {
  return Math.round(Number(valor.toString()) * 100);
}

/**
 * A troca pode ser por qualquer produto ativo da loja, desde que tenha o mesmo valor
 * unitário pago pelo item devolvido (comparação em centavos, sem diferença a pagar ou devolver).
 */
export function trocaTemMesmoValor(
  precoPagoUnitario: { toString(): string } | number | string,
  precoProdutoDesejado: { toString(): string } | number | string
): boolean {
  const pago = paraCentavos(precoPagoUnitario);
  const desejado = paraCentavos(precoProdutoDesejado);
  return Number.isSafeInteger(pago) && pago > 0 && pago === desejado;
}

export function tituloSolicitacaoRegistrada(acaoDesejada: AcaoTroca): string {
  return acaoDesejada === 'ARREPENDIMENTO_REEMBOLSO'
    ? 'Solicitação de devolução registrada'
    : acaoDesejada === 'VALE_COMPRAS'
      ? 'Solicitação de vale-compras registrada'
      : 'Solicitação de troca registrada';
}

/** Título, mensagem e detalhes do e-mail enviado quando o lojista conclui a solicitação. */
export function mensagemConclusaoSolicitacao(
  solicitacao: SolicitacaoTroca & { pecaDevolvida?: string; pecaEnviada?: string }
): { titulo: string; mensagem: string; detalhes: string[] } {
  const detalhes = [`Protocolo de postagem: ${solicitacao.codigoPostagem}`];
  if (solicitacao.pecaDevolvida) {
    detalhes.push(`Peça devolvida: ${solicitacao.quantidade}× ${solicitacao.pecaDevolvida}`);
  }
  if (solicitacao.acaoDesejada === 'TROCA_TAMANHO') {
    const pecaEnviada = solicitacao.pecaEnviada ?? solicitacao.varianteDesejadaSku;
    if (pecaEnviada) detalhes.push(`Peça enviada: ${solicitacao.quantidade}× ${pecaEnviada}`);
    return { titulo: 'Troca concluída', mensagem: 'A loja concluiu a troca pelo produto solicitado.', detalhes };
  }
  if (solicitacao.acaoDesejada === 'VALE_COMPRAS') {
    if (solicitacao.codigoVale) detalhes.push(`Código do vale: ${solicitacao.codigoVale}`);
    if (solicitacao.valorVale !== null) detalhes.push(`Valor do vale: ${formatarReais(solicitacao.valorVale)}`);
    return {
      titulo: 'Vale-compras emitido',
      mensagem: 'A loja concluiu a solicitação e emitiu um vale-compras simulado.',
      detalhes,
    };
  }
  if (solicitacao.valorReembolsado !== null) detalhes.push(`Valor registrado: ${formatarReais(solicitacao.valorReembolsado)}`);
  return {
    titulo: 'Estorno simulado concluído',
    mensagem: 'A loja concluiu a devolução e registrou o estorno simulado.',
    detalhes,
  };
}
