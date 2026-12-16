const STATUS_LABELS: Record<string, string> = {
  PENDENTE_PAGAMENTO: 'Aguardando pagamento',
  CANCELADO: 'Pedido cancelado',
  PAGO: 'Pedido confirmado',
  ENVIADO: 'Pedido enviado',
  ENTREGUE: 'Pedido entregue',
  TROCA_SOLICITADA: 'Troca solicitada',
  DEVOLUCAO_SOLICITADA: 'Devolução solicitada',
  TROCA_CONCLUIDA: 'Troca concluída',
  VALE_EMITIDO: 'Vale de compras emitido',
  REEMBOLSADO: 'Reembolso simulado concluído',
};

export function obterRotuloStatusPedido(status: string): string {
  return STATUS_LABELS[status] ?? 'Status atualizado';
}

const ACAO_POS_VENDA_LABELS: Record<string, string> = {
  TROCA_TAMANHO: 'Troca por outro produto',
  VALE_COMPRAS: 'Vale-compras',
  ARREPENDIMENTO_REEMBOLSO: 'Devolução com estorno',
};

const STATUS_SOLICITACAO_LABELS: Record<string, string> = {
  SOLICITADA: 'Aguardando o produto chegar na loja',
  RECEBIDA: 'Produto recebido · falta concluir',
  CONCLUIDA: 'Concluída',
};

export function obterRotuloAcaoPosVenda(acao: string): string {
  return ACAO_POS_VENDA_LABELS[acao] ?? acao.replaceAll('_', ' ').toLowerCase();
}

export function obterRotuloStatusSolicitacao(status: string): string {
  return STATUS_SOLICITACAO_LABELS[status] ?? status.toLowerCase();
}

/** Solicitações que ainda pedem uma ação do lojista (registrar recebimento ou concluir). */
export function solicitacaoPendente(status: string): boolean {
  return status === 'SOLICITADA' || status === 'RECEBIDA';
}
