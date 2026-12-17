import type { Dispatch, FormEventHandler, RefObject, SetStateAction } from 'react';
import type { PaginaPedidos, Pedido, Produto, ResumoPedidos } from '../services/api';

export type AbaAdmin = 'catalogo' | 'vendas';
export type StatusVenda = 'TODOS' | 'PENDENTE_PAGAMENTO' | 'PAGO' | 'ENVIADO' | 'ENTREGUE' | 'TROCA_SOLICITADA' | 'DEVOLUCAO_SOLICITADA' | 'CANCELADO' | 'REEMBOLSADO' | 'TROCA_CONCLUIDA' | 'VALE_EMITIDO';

export interface VarianteForm {
  sku: string;
  cor: string;
  tamanho: string;
  quantidadeEstoque: number;
  imagemUrl: string;
}

export interface AdminProductFormModel {
  handleCriarProduto: FormEventHandler<HTMLFormElement>;
  novoNome: string;
  setNovoNome: Dispatch<SetStateAction<string>>;
  novoPreco: string;
  setNovoPreco: Dispatch<SetStateAction<string>>;
  novaCategoria: string;
  setNovaCategoria: Dispatch<SetStateAction<string>>;
  novaComposicao: string;
  setNovaComposicao: Dispatch<SetStateAction<string>>;
  novaImagemArquivo: File | null;
  setNovaImagemArquivo: Dispatch<SetStateAction<File | null>>;
  imagemInputRef: RefObject<HTMLInputElement | null>;
  avisar: (tipo: 'ok' | 'erro', texto: string) => void;
  novaImagemPreview: string | null;
  novasVariantes: VarianteForm[];
  setNovasVariantes: Dispatch<SetStateAction<VarianteForm[]>>;
  avisosSkuNovasVariantes: string[];
  novaDescricao: string;
  setNovaDescricao: Dispatch<SetStateAction<string>>;
  salvandoProduto: boolean;
  formatarMoeda: (valor: number | string) => string;
  fallbackImage: string;
}

export interface AdminInventoryModel {
  produtos: Produto[];
  setProdutoParaVariante: Dispatch<SetStateAction<Produto | null>>;
  setProdutoEmEdicao: Dispatch<SetStateAction<Produto | null>>;
  handleExcluirProduto: (produto: Produto) => void;
  handleAjustarEstoque: (sku: string, novaQuantidade: number) => void;
  formatarMoeda: (valor: number | string) => string;
}

export interface AdminSalesModel {
  produtos: Produto[];
  /** Página aberta do histórico; null antes da primeira resposta da API. */
  paginaVendas: PaginaPedidos | null;
  resumoVendas: ResumoPedidos;
  paginaAtual: number;
  irParaPagina: (pagina: number) => void;
  carregandoVendas: boolean;
  buscaVenda: string;
  setBuscaVenda: Dispatch<SetStateAction<string>>;
  filtroStatusVendas: StatusVenda;
  setFiltroStatusVendas: Dispatch<SetStateAction<StatusVenda>>;
  dataInicialVendas: string;
  setDataInicialVendas: Dispatch<SetStateAction<string>>;
  dataFinalVendas: string;
  setDataFinalVendas: Dispatch<SetStateAction<string>>;
  erroHistoricoVendas: string | null;
  carregarDados: () => Promise<void>;
  handleMarcarEntregue: (pedidoId: number) => void;
  handleCancelarPedido: (pedido: Pedido) => void;
  handleReceberSolicitacao: (solicitacaoId: number) => void;
  handleConcluirSolicitacao: (solicitacaoId: number) => void;
  codigosRastreio: Record<number, string>;
  setCodigoRastreio: (pedidoId: number, codigo: string) => void;
  handleMarcarEnviado: (pedidoId: number) => void;
  pedidoEnviandoId: number | null;
  pedidoExpandidoId: number | null;
  setPedidoExpandidoId: Dispatch<SetStateAction<number | null>>;
  formatarMoeda: (valor: number | string) => string;
}

export interface AdminDashboardModel {
  handleLogoutAdmin: () => void;
  kpis: { faturamento: number; totalPedidos: number; totalPecas: number; criticos: number };
  abaAdmin: AbaAdmin;
  setAbaAdmin: Dispatch<SetStateAction<AbaAdmin>>;
  resumoVendas: ResumoPedidos;
  formatarMoeda: (valor: number | string) => string;
  fallbackImage: string;
  productForm: AdminProductFormModel;
  inventory: AdminInventoryModel;
  sales: AdminSalesModel;
}

export interface AdminDashboardProps {
  dashboard: AdminDashboardModel;
}

export interface AdminLoginModel {
  adminLogado: boolean;
  handleLoginAdmin: FormEventHandler<HTMLFormElement>;
  loginEmail: string;
  setLoginEmail: Dispatch<SetStateAction<string>>;
  loginSenha: string;
  setLoginSenha: Dispatch<SetStateAction<string>>;
  autenticando: boolean;
}

export interface AdminVariantModalModel {
  produtoParaVariante: Produto | null;
  setProdutoParaVariante: Dispatch<SetStateAction<Produto | null>>;
  varSku: string;
  avisoSkuVariante: string;
  setVarSku: Dispatch<SetStateAction<string>>;
  varCor: string;
  setVarCor: Dispatch<SetStateAction<string>>;
  varTamanho: string;
  setVarTamanho: Dispatch<SetStateAction<string>>;
  varEstoque: string;
  setVarEstoque: Dispatch<SetStateAction<string>>;
  varImagem: string;
  setVarImagem: Dispatch<SetStateAction<string>>;
  handleAdicionarVariante: FormEventHandler<HTMLFormElement>;
}
