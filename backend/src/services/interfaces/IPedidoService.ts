import type {
  PaginaPedidos,
  PedidoComDetalhes,
  ResumoPedidos,
} from '../../repositories/interfaces/IPedidoRepository.js';
import type { ITrocaService } from './ITrocaService.js';

export type PedidoAcompanhamento = {
  id: number;
  status: string;
  valorTotal: number;
  valorFrete: number;
  enderecoEntrega: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento: string | null;
    bairro: string;
    cidade: string;
    estado: string;
  };
  criadoEm: Date;
  pagoEm: Date | null;
  canceladoEm: Date | null;
  expiraEm: Date | null;
  enviadoEm: Date | null;
  codigoRastreio: string | null;
  estornadoEm: Date | null;
  valorEstornado: number | null;
  entregueEm: Date | null;
  recebimentoConfirmadoEm: Date | null;
  itens: Array<{
    id: number;
    varianteSku: string;
    nomeProduto: string;
    cor: string;
    tamanho: string;
    quantidade: number;
    precoUnitario: number;
  }>;
  solicitacoesTroca: Array<{
    id: number;
    acaoDesejada: string;
    codigoPostagem: string;
    status: string;
    itemPedidoId: number | null;
    quantidade: number;
    varianteDesejadaSku: string | null;
    recebidoEm: Date | null;
    concluidaEm: Date | null;
    valorReembolsado: number | null;
    valorVale: number | null;
    codigoVale: string | null;
    criadoEm: Date;
  }>;
};

/** Pedidos; inclui o pós-venda (ITrocaService), que é delegado ao TrocaServiceImpl. */
export interface IPedidoService extends ITrocaService {
  listar(): Promise<PedidoComDetalhes[]>;
  listarPaginado(query: Record<string, unknown>): Promise<PaginaPedidos>;
  resumo(): Promise<ResumoPedidos>;
  criar(dados: unknown): Promise<PedidoComDetalhes>;
  acompanhar(dados: unknown): Promise<PedidoAcompanhamento>;
  confirmarPagamentoSimulado(
    idInformado: string | undefined,
    dados: unknown
  ): Promise<PedidoComDetalhes>;
  cancelarPedidoCliente(idInformado: string | undefined, dados: unknown): Promise<PedidoComDetalhes>;
  cancelarPedidoAdmin(idInformado: string | undefined): Promise<PedidoComDetalhes>;
  expirarPedidosPendentes(): Promise<number>;
  marcarEntregue(idInformado: string | undefined): Promise<PedidoComDetalhes>;
  marcarEnviado(idInformado: string | undefined, codigoRastreio: unknown): Promise<PedidoComDetalhes>;
  confirmarRecebimentoCliente(idInformado: string | undefined, dados: unknown): Promise<PedidoComDetalhes>;
}
