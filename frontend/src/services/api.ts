const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const API_URL = (configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:3333/api' : ''))
  .replace(/\/+$/, '');

if (!API_URL) {
  throw new Error('Configure VITE_API_URL com o endereço da API antes do build de produção.');
}

const TOKEN_KEY = 'atelier_admin_token';

export interface VarianteProduto {
  id: string;
  sku: string;
  cor: string;
  tamanho: string;
  quantidadeEstoque: number;
  imagemUrl?: string | null;
  produtoId: number;
}

export interface Produto {
  id: number;
  nome: string;
  descricao?: string | null;
  precoBase: number | string;
  categoria: string;
  composicaoTextil?: string | null;
  imagemUrl?: string | null;
  ativo: boolean;
  criadoEm: string;
  variantes: VarianteProduto[];
}

export interface ItemPedido {
  id: number;
  pedidoId: number;
  varianteSku: string;
  nomeProduto: string;
  cor: string;
  tamanho: string;
  quantidade: number;
  precoUnitario: number | string;
}

export interface SolicitacaoTroca {
  id: number;
  pedidoId: number;
  motivo: string;
  acaoDesejada: string;
  codigoPostagem: string;
  itemPedidoId?: number | null;
  quantidade: number;
  varianteDesejadaSku?: string | null;
  status: string;
  recebidoEm?: string | null;
  concluidaEm?: string | null;
  valorReembolsado?: number | string | null;
  valorVale?: number | string | null;
  codigoVale?: string | null;
  criadoEm: string;
}

export interface Pedido {
  id: number;
  clienteNome: string;
  clienteEmail: string;
  clienteCpf: string;
  metodoPagamento: string;
  status: string;
  valorTotal: number | string;
  valorFrete: number | string;
  enderecoCep: string;
  enderecoLogradouro: string;
  enderecoNumero: string;
  enderecoComplemento?: string | null;
  enderecoBairro: string;
  enderecoCidade: string;
  enderecoEstado: string;
  pagoEm?: string | null;
  canceladoEm?: string | null;
  enviadoEm?: string | null;
  codigoRastreio?: string | null;
  expiraEm?: string | null;
  estoqueBaixado?: boolean;
  estornadoEm?: string | null;
  valorEstornado?: number | string | null;
  entregueEm?: string | null;
  recebimentoConfirmadoEm?: string | null;
  criadoEm: string;
  itens: ItemPedido[];
  solicitacoesTroca: SolicitacaoTroca[];
}

export interface PaginaPedidos {
  itens: Pedido[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
}

export interface ResumoPedidos {
  totalPedidos: number;
  faturamento: number | string;
  pendentes: Pedido[];
}

export interface FiltroVendas {
  pagina: number;
  porPagina: number;
  busca: string;
  status: string;
  dataInicial: string;
  dataFinal: string;
}

export interface PedidoAcompanhamento {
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
  criadoEm: string;
  pagoEm: string | null;
  canceladoEm: string | null;
  expiraEm: string | null;
  enviadoEm: string | null;
  codigoRastreio: string | null;
  estornadoEm: string | null;
  valorEstornado: number | null;
  entregueEm: string | null;
  recebimentoConfirmadoEm: string | null;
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
    recebidoEm: string | null;
    concluidaEm: string | null;
    valorReembolsado: number | null;
    valorVale: number | null;
    codigoVale: string | null;
    criadoEm: string;
  }>;
}

function getAdminHeaders(): Record<string, string> {
  const token = sessionStorage.getItem(TOKEN_KEY) || '';
  return {
    'Content-Type': 'application/json',
    'x-admin-token': token,
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    // Sessão do painel expirada ou revogada: força novo login na próxima abertura do painel.
    if (res.status === 401 && sessionStorage.getItem(TOKEN_KEY)) sessionStorage.removeItem(TOKEN_KEY);
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.erro || err.message || `Erro HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  // Autenticação Admin
  async loginAdmin(email: string, senha: string): Promise<{ token: string; usuario: string }> {
    const res = await fetch(`${API_URL}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }),
    });
    const data = await handleResponse<{ token: string; usuario: string }>(res);
    sessionStorage.setItem(TOKEN_KEY, data.token);
    return data;
  },

  logoutAdmin() {
    const token = sessionStorage.getItem(TOKEN_KEY) || '';
    sessionStorage.removeItem(TOKEN_KEY);
    void fetch(`${API_URL}/admin/logout`, {
      method: 'POST',
      headers: { 'x-admin-token': token },
    }).catch(() => undefined);
  },

  isAdminAutenticado(): boolean {
    return Boolean(sessionStorage.getItem(TOKEN_KEY));
  },

  // Catálogo e Variantes
  async listarProdutos(): Promise<Produto[]> {
    const res = await fetch(`${API_URL}/produtos`);
    return handleResponse<Produto[]>(res);
  },

  async criarProduto(dados: {
    nome: string;
    descricao?: string;
    precoBase: number;
    categoria: string;
    composicaoTextil?: string;
    variantes: Array<{
      sku: string;
      cor: string;
      tamanho: string;
      quantidadeEstoque: number;
      imagemUrl?: string;
    }>;
  }, imagem?: File) {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('precoBase', String(dados.precoBase));
    formData.append('categoria', dados.categoria);
    formData.append('variantes', JSON.stringify(dados.variantes));
    if (dados.descricao) formData.append('descricao', dados.descricao);
    if (dados.composicaoTextil) formData.append('composicaoTextil', dados.composicaoTextil);
    if (imagem) formData.append('imagem', imagem);

    const res = await fetch(`${API_URL}/produtos`, {
      method: 'POST',
      headers: { 'x-admin-token': sessionStorage.getItem(TOKEN_KEY) || '' },
      body: formData,
    });
    return handleResponse(res);
  },

  async atualizarProduto(
    id: number,
    dados: {
      nome: string;
      precoBase: number;
      categoria: string;
      composicaoTextil: string;
      descricao: string;
    },
    imagem?: File
  ): Promise<{ dados: Produto }> {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('precoBase', String(dados.precoBase));
    formData.append('categoria', dados.categoria);
    formData.append('composicaoTextil', dados.composicaoTextil);
    formData.append('descricao', dados.descricao);
    if (imagem) formData.append('imagem', imagem);

    const res = await fetch(`${API_URL}/produtos/${id}`, {
      method: 'PATCH',
      headers: { 'x-admin-token': sessionStorage.getItem(TOKEN_KEY) || '' },
      body: formData,
    });
    return handleResponse<{ dados: Produto }>(res);
  },

  async adicionarVariante(
    produtoId: number,
    dados: {
      sku: string;
      cor: string;
      tamanho: string;
      quantidadeEstoque: number;
      imagemUrl?: string;
    }
  ): Promise<VarianteProduto> {
    const res = await fetch(`${API_URL}/produtos/${produtoId}/variantes`, {
      method: 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(dados),
    });
    return handleResponse<VarianteProduto>(res);
  },

  async atualizarEstoque(sku: string, quantidadeEstoque: number): Promise<VarianteProduto> {
    const res = await fetch(`${API_URL}/produtos/variantes/${encodeURIComponent(sku)}/estoque`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ quantidadeEstoque }),
    });
    return handleResponse<VarianteProduto>(res);
  },

  async removerProduto(id: number): Promise<void> {
    const res = await fetch(`${API_URL}/produtos/${id}`, {
      method: 'DELETE',
      headers: getAdminHeaders(),
    });
    return handleResponse<void>(res);
  },

// Pedidos e Trocas (CDC 7 dias)
  /** Uma página do histórico de vendas, filtrada no servidor. */
  async listarVendas(filtro: FiltroVendas): Promise<PaginaPedidos> {
    const params = new URLSearchParams({
      pagina: String(filtro.pagina),
      porPagina: String(filtro.porPagina),
    });
    if (filtro.busca.trim()) params.set('busca', filtro.busca.trim());
    if (filtro.status && filtro.status !== 'TODOS') params.set('status', filtro.status);
    if (filtro.dataInicial) params.set('dataInicial', filtro.dataInicial);
    if (filtro.dataFinal) params.set('dataFinal', filtro.dataFinal);
    const res = await fetch(`${API_URL}/pedidos?${params}`, {
      headers: getAdminHeaders(),
    });
    return handleResponse<PaginaPedidos>(res);
  },

  /** Totais do painel e trocas/devoluções pendentes, independentes da página aberta. */
  async resumoVendas(): Promise<ResumoPedidos> {
    const res = await fetch(`${API_URL}/pedidos/resumo`, {
      headers: getAdminHeaders(),
    });
    return handleResponse<ResumoPedidos>(res);
  },

  async criarPedido(dados: {
    clienteNome: string;
    clienteEmail: string;
    clienteCpf: string;
    metodoPagamento: string;
    enderecoEntrega: {
      cep: string;
      logradouro: string;
      numero: string;
      complemento?: string;
      bairro: string;
      cidade: string;
      estado: string;
    };
    itens: Array<{ varianteSku: string; quantidade: number }>;
  }): Promise<Pedido> {
    const res = await fetch(`${API_URL}/pedidos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });
    return handleResponse<Pedido>(res);
  },

  async confirmarPagamentoSimulado(
    pedidoId: number,
    clienteEmail: string
  ): Promise<Pedido> {
    const res = await fetch(`${API_URL}/pedidos/${pedidoId}/pagamento-simulado`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clienteEmail }),
    });
    return handleResponse<Pedido>(res);
  },

  async cancelarPedidoCliente(pedidoId: number, clienteEmail: string): Promise<Pedido> {
    const res = await fetch(`${API_URL}/pedidos/${pedidoId}/cancelar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clienteEmail }),
    });
    return handleResponse<Pedido>(res);
  },

  async confirmarRecebimentoPedido(pedidoId: number, clienteEmail: string): Promise<Pedido> {
    const res = await fetch(`${API_URL}/pedidos/${pedidoId}/confirmar-recebimento`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clienteEmail }),
    });
    return handleResponse<Pedido>(res);
  },

  async cancelarPedidoAdmin(pedidoId: number): Promise<Pedido> {
    const res = await fetch(`${API_URL}/pedidos/${pedidoId}/cancelar-admin`, {
      method: 'POST',
      headers: getAdminHeaders(),
    });
    return handleResponse<Pedido>(res);
  },

  async consultarAcompanhamento(dados: {
    pedidoId: number;
    clienteEmail: string;
  }): Promise<PedidoAcompanhamento> {
    const res = await fetch(`${API_URL}/pedidos/consultar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });
    return handleResponse<PedidoAcompanhamento>(res);
  },

  async estimarFrete(estado: string, subtotalCentavos: number): Promise<number> {
    const res = await fetch(`${API_URL}/frete/estimativa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado, subtotalCentavos }),
    });
    const cotacao = await handleResponse<{ freteCentavos: number }>(res);
    return cotacao.freteCentavos;
  },

  async marcarEntregue(pedidoId: number): Promise<Pedido> {
    const res = await fetch(`${API_URL}/pedidos/${pedidoId}/entregar`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
    });
    return handleResponse<Pedido>(res);
  },

  async marcarEnviado(pedidoId: number, codigoRastreio: string): Promise<Pedido> {
    const res = await fetch(`${API_URL}/pedidos/${pedidoId}/enviar`, {
      method: 'PATCH',
      headers: getAdminHeaders(),
      body: JSON.stringify({ codigoRastreio }),
    });
    return handleResponse<Pedido>(res);
  },

  async solicitarTroca(dados: {
    pedidoId: number;
    clienteEmail: string;
    motivo: string;
    acaoDesejada: string;
    itemPedidoId?: number;
    quantidade?: number;
    varianteDesejadaSku?: string;
  }): Promise<SolicitacaoTroca> {
    const res = await fetch(`${API_URL}/trocas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });
    return handleResponse<SolicitacaoTroca>(res);
  },

  async marcarSolicitacaoRecebida(solicitacaoId: number): Promise<SolicitacaoTroca> {
    const res = await fetch(`${API_URL}/trocas/${solicitacaoId}/recebida`, {
      method: 'PATCH', headers: getAdminHeaders(),
    });
    return handleResponse<SolicitacaoTroca>(res);
  },

  async concluirSolicitacao(solicitacaoId: number): Promise<SolicitacaoTroca> {
    const res = await fetch(`${API_URL}/trocas/${solicitacaoId}/concluir`, {
      method: 'PATCH', headers: getAdminHeaders(),
    });
    return handleResponse<SolicitacaoTroca>(res);
  },
};
