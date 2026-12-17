import type {
  ItemPedido,
  Pedido,
  SolicitacaoTroca,
} from '../../generated/prisma/client.js';
import type { FiltroPedidos } from '../../utils/filtroPedidos.js';

export type PedidoComDetalhes = Pedido & {
  itens: ItemPedido[];
  solicitacoesTroca: SolicitacaoTroca[];
};

/** Solicitação concluída, com as peças descritas por nome para o e-mail ao cliente. */
export type SolicitacaoConcluida = SolicitacaoTroca & {
  /** Ex.: "Camisa · Azul/M". */
  pecaDevolvida?: string;
  pecaEnviada?: string;
};

export type ItemPedidoDTO = {
  varianteSku: string;
  quantidade: number;
};

export type CriarPedidoDTO = {
  clienteNome: string;
  clienteEmail: string;
  clienteCpf: string;
  metodoPagamento: 'PIX' | 'CARTAO_CREDITO' | 'BOLETO';
  enderecoEntrega: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    estado: string;
  };
  itens: ItemPedidoDTO[];
};

export type NovaSolicitacaoTrocaDTO = {
  pedidoId: number;
  entregueEm: Date;
  motivo: string;
  acaoDesejada: 'TROCA_TAMANHO' | 'VALE_COMPRAS' | 'ARREPENDIMENTO_REEMBOLSO';
  itemPedidoId?: number;
  quantidade?: number;
  varianteDesejadaSku?: string;
  codigoPostagem: string;
};

export type ResultadoEntrega =
  | { tipo: 'entregue'; pedido: PedidoComDetalhes }
  | { tipo: 'nao_encontrado' }
  | { tipo: 'ja_entregue' }
  | { tipo: 'estado_invalido' };

/** Uma página do histórico de vendas, já filtrada. */
export type PaginaPedidos = {
  itens: PedidoComDetalhes[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
};

/** Números do painel que não dependem da página aberta. */
export type ResumoPedidos = {
  totalPedidos: number;
  /** Soma dos pedidos pagos (exclui pendentes e cancelados), em reais. */
  faturamento: string;
  /** Pedidos com troca ou devolução esperando ação do lojista. */
  pendentes: PedidoComDetalhes[];
};

export interface IPedidoRepository {
  listar(): Promise<PedidoComDetalhes[]>;
  listarPaginado(filtro: FiltroPedidos): Promise<{ itens: PedidoComDetalhes[]; total: number }>;
  resumo(): Promise<ResumoPedidos>;
  buscarPorId(id: number): Promise<Pedido | null>;
  buscarParaAcompanhamento(id: number): Promise<PedidoComDetalhes | null>;
  criar(dados: CriarPedidoDTO): Promise<PedidoComDetalhes>;
  confirmarPagamentoSimulado(id: number): Promise<PedidoComDetalhes>;
  cancelarPedido(id: number, somentePendente?: boolean): Promise<PedidoComDetalhes>;
  expirarPedidosPendentes(agora?: Date): Promise<PedidoComDetalhes[]>;
  marcarEntregue(id: number): Promise<ResultadoEntrega>;
  marcarEnviado(id: number, codigoRastreio: string): Promise<PedidoComDetalhes>;
  confirmarRecebimento(id: number): Promise<PedidoComDetalhes>;
  criarSolicitacaoTroca(dados: NovaSolicitacaoTrocaDTO): Promise<SolicitacaoTroca | null>;
  marcarSolicitacaoRecebida(id: number): Promise<SolicitacaoTroca>;
  concluirSolicitacao(id: number): Promise<SolicitacaoConcluida>;
}
