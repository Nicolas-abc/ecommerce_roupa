import { AppError } from '../errors/appError.js';

export const STATUS_PEDIDO = [
  'PENDENTE_PAGAMENTO',
  'PAGO',
  'ENVIADO',
  'ENTREGUE',
  'TROCA_SOLICITADA',
  'DEVOLUCAO_SOLICITADA',
  'CANCELADO',
  'REEMBOLSADO',
  'TROCA_CONCLUIDA',
  'VALE_EMITIDO',
] as const;

/** Solicitações de troca/devolução que ainda esperam uma ação do lojista. */
export const STATUS_SOLICITACAO_PENDENTE = ['SOLICITADA', 'RECEBIDA'];

export const POR_PAGINA_PADRAO = 10;
export const POR_PAGINA_MAXIMO = 50;

/** Fuso da loja: as datas do filtro são dias do calendário de Brasília (sem horário de verão). */
const FUSO_LOJA = '-03:00';

export type FiltroPedidos = {
  pagina: number;
  porPagina: number;
  busca: string;
  status: (typeof STATUS_PEDIDO)[number] | null;
  /** Início do dia inicial (inclusivo). */
  desde: Date | null;
  /** Início do dia seguinte ao final (exclusivo). */
  ate: Date | null;
};

function texto(valor: unknown): string {
  if (Array.isArray(valor)) return texto(valor[0]);
  return typeof valor === 'string' ? valor.trim() : '';
}

function inteiro(valor: unknown, padrao: number, minimo: number, maximo: number): number {
  const bruto = texto(valor);
  if (!bruto) return padrao;
  if (!/^\d+$/.test(bruto)) throw new AppError('Paginação inválida.', 400);
  return Math.min(Math.max(Number(bruto), minimo), maximo);
}

function inicioDoDia(valor: unknown, deslocamentoDias = 0): Date | null {
  const bruto = texto(valor);
  if (!bruto) return null;
  const data = /^\d{4}-\d{2}-\d{2}$/.test(bruto) ? new Date(`${bruto}T00:00:00${FUSO_LOJA}`) : null;
  if (!data || Number.isNaN(data.getTime())) throw new AppError('Data inválida. Use o formato AAAA-MM-DD.', 400);
  data.setUTCDate(data.getUTCDate() + deslocamentoDias);
  return data;
}

/** Lê os filtros de `GET /pedidos?pagina=&porPagina=&busca=&status=&dataInicial=&dataFinal=`. */
export function interpretarFiltroPedidos(query: Record<string, unknown>): FiltroPedidos {
  const status = texto(query.status).toUpperCase();
  if (status && status !== 'TODOS' && !(STATUS_PEDIDO as readonly string[]).includes(status)) {
    throw new AppError('Status de pedido inválido.', 400);
  }
  return {
    pagina: inteiro(query.pagina, 1, 1, 100_000),
    porPagina: inteiro(query.porPagina, POR_PAGINA_PADRAO, 1, POR_PAGINA_MAXIMO),
    busca: texto(query.busca).slice(0, 100),
    status: status && status !== 'TODOS' ? (status as FiltroPedidos['status']) : null,
    desde: inicioDoDia(query.dataInicial),
    ate: inicioDoDia(query.dataFinal, 1),
  };
}
