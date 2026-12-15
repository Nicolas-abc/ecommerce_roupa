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
