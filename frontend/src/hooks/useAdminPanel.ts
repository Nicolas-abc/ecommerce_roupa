import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { api, type Pedido, type Produto } from '../services/api';
import { useVendasAdmin } from './useVendasAdmin';
import { FALLBACK_IMG, formatarMoeda } from '../utils/display';

interface UseAdminPanelOptions {
  produtos: Produto[];
  carregarDados: () => Promise<void>;
  avisar: (tipo: 'ok' | 'erro', texto: string) => void;
  abrirLoja: () => void;
}

export function useAdminPanel({
  produtos,
  carregarDados,
  avisar,
  abrirLoja,
}: UseAdminPanelOptions) {
  const [adminLogado, setAdminLogado] = useState(() => api.isAdminAutenticado());
  const [loginEmail, setLoginEmail] = useState('');
  const [loginSenha, setLoginSenha] = useState('');
  const [autenticando, setAutenticando] = useState(false);

  const [abaAdmin, setAbaAdmin] = useState<'catalogo' | 'vendas'>('catalogo');
  const [pedidoExpandidoId, setPedidoExpandidoId] = useState<number | null>(null);
  const [codigosRastreio, setCodigosRastreio] = useState<Record<number, string>>({});
  const [pedidoEnviandoId, setPedidoEnviandoId] = useState<number | null>(null);
  const vendas = useVendasAdmin(adminLogado);
  const { carregarVendas, limparVendas, resumoVendas } = vendas;
  // Depois de uma ação do lojista, atualiza o catálogo (estoque) e as vendas juntos.
  const carregarTudo = async () => {
    await Promise.all([carregarDados(), carregarVendas()]);
  };

  const [novoNome, setNovoNome] = useState('');
  const [novoPreco, setNovoPreco] = useState('');
  const [novaCategoria, setNovaCategoria] = useState('Camisas & Tops');
  const [novaComposicao, setNovaComposicao] = useState('');
  const [novaDescricao, setNovaDescricao] = useState('');
  const [novaImagemArquivo, setNovaImagemArquivo] = useState<File | null>(null);
  const novaImagemPreview = useMemo(
    () => (novaImagemArquivo ? URL.createObjectURL(novaImagemArquivo) : null),
    [novaImagemArquivo]
  );
  useEffect(() => {
    if (!novaImagemPreview) return;
    return () => URL.revokeObjectURL(novaImagemPreview);
  }, [novaImagemPreview]);
  const [salvandoProduto, setSalvandoProduto] = useState(false);
  const imagemInputRef = useRef<HTMLInputElement>(null);
  const [novasVariantes, setNovasVariantes] = useState([
    { sku: '', cor: 'Off-White', tamanho: 'M', quantidadeEstoque: 10, imagemUrl: '' },
  ]);

  const [produtoParaVariante, setProdutoParaVariante] = useState<Produto | null>(null);
  const [varSku, setVarSku] = useState('');
  const [varCor, setVarCor] = useState('');
  const [varTamanho, setVarTamanho] = useState('M');
  const [varEstoque, setVarEstoque] = useState('8');
  const [varImagem, setVarImagem] = useState('');

  const kpis = useMemo(() => {
    const totalPecas = produtos.reduce(
      (total, produto) =>
        total + produto.variantes.reduce((estoque, variante) => estoque + variante.quantidadeEstoque, 0),
      0
    );
    const criticos = produtos.reduce(
      (total, produto) =>
        total + produto.variantes.filter((variante) => variante.quantidadeEstoque > 0 && variante.quantidadeEstoque <= 3).length,
      0
    );
    return {
      faturamento: Number(resumoVendas.faturamento),
      totalPedidos: resumoVendas.totalPedidos,
      totalPecas,
      criticos,
    };
  }, [resumoVendas, produtos]);

  const handleLoginAdmin = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    try {
      setAutenticando(true);
      await api.loginAdmin(loginEmail, loginSenha);
      setAdminLogado(true);
      setLoginSenha('');
      await carregarDados();
      avisar('ok', 'Acesso administrativo liberado.');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível entrar no painel.');
    } finally {
      setAutenticando(false);
    }
  };

  const handleLogoutAdmin = () => {
    api.logoutAdmin();
    setAdminLogado(false);
    limparVendas();
    abrirLoja();
    avisar('ok', 'Sessão administrativa encerrada.');
  };

  // Aviso de SKU repetido enquanto o lojista digita: compara com o catálogo carregado
  // e com as outras linhas do mesmo formulário (o backend confere de novo ao salvar).
  const normalizarSku = (sku: string) => sku.trim().toUpperCase();
  const produtoComSku = (sku: string) =>
    produtos.find((produto) => produto.variantes.some((variante) => normalizarSku(variante.sku) === sku));
  const avisoSku = (sku: string, outrasDoFormulario: string[] = []) => {
    const normalizado = normalizarSku(sku);
    if (!normalizado) return '';
    const produto = produtoComSku(normalizado);
    if (produto) return `SKU já cadastrado no produto "${produto.nome}".`;
    if (outrasDoFormulario.some((outro) => normalizarSku(outro) === normalizado)) {
      return 'SKU repetido neste formulário.';
    }
    return '';
  };
  const avisosSkuNovasVariantes = novasVariantes.map((variante, indice) =>
    avisoSku(variante.sku, novasVariantes.filter((_, outro) => outro !== indice).map((item) => item.sku))
  );
  const avisoSkuVariante = avisoSku(varSku);

  const handleCriarProduto = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const primeiroAviso = avisosSkuNovasVariantes.find(Boolean);
    if (primeiroAviso) {
      avisar('erro', primeiroAviso);
      return;
    }
    try {
      setSalvandoProduto(true);
      await api.criarProduto({
        nome: novoNome,
        precoBase: Number(novoPreco),
        categoria: novaCategoria,
        composicaoTextil: novaComposicao || undefined,
        descricao: novaDescricao || undefined,
        variantes: novasVariantes.map((variante) => ({
          ...variante,
          sku: variante.sku.trim().toUpperCase(),
          quantidadeEstoque: Number(variante.quantidadeEstoque),
          imagemUrl: variante.imagemUrl || undefined,
        })),
      }, novaImagemArquivo || undefined);
      setNovoNome('');
      setNovoPreco('');
      setNovaComposicao('');
      setNovaDescricao('');
      setNovaImagemArquivo(null);
      if (imagemInputRef.current) imagemInputRef.current.value = '';
      setNovasVariantes([
        { sku: '', cor: 'Off-White', tamanho: 'M', quantidadeEstoque: 10, imagemUrl: '' },
      ]);
      await carregarTudo();
      avisar('ok', 'Peça cadastrada no catálogo com sucesso!');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível salvar o produto.');
    } finally {
      setSalvandoProduto(false);
    }
  };

  const handleAdicionarVariante = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!produtoParaVariante) return;
    if (avisoSkuVariante) {
      avisar('erro', avisoSkuVariante);
      return;
    }
    try {
      await api.adicionarVariante(produtoParaVariante.id, {
        sku: varSku.trim().toUpperCase(),
        cor: varCor,
        tamanho: varTamanho,
        quantidadeEstoque: Number(varEstoque),
        imagemUrl: varImagem || undefined,
      });
      setProdutoParaVariante(null);
      setVarSku('');
      setVarCor('');
      setVarImagem('');
      await carregarTudo();
      avisar('ok', 'Nova variante adicionada ao produto!');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível adicionar a variante.');
    }
  };

  const handleAjustarEstoque = async (sku: string, novaQuantidade: number) => {
    if (novaQuantidade < 0) return;
    try {
      await api.atualizarEstoque(sku, novaQuantidade);
      await carregarTudo();
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível atualizar o estoque.');
    }
  };

  const [produtoEmEdicao, setProdutoEmEdicao] = useState<Produto | null>(null);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const handleSalvarEdicao = async (
    dados: { nome: string; precoBase: number; categoria: string; composicaoTextil: string; descricao: string },
    imagem?: File
  ) => {
    if (!produtoEmEdicao) return;
    setSalvandoEdicao(true);
    try {
      await api.atualizarProduto(produtoEmEdicao.id, dados, imagem);
      setProdutoEmEdicao(null);
      await carregarTudo();
      avisar('ok', `Produto "${dados.nome.trim()}" atualizado.`);
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível salvar as alterações.');
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const handleExcluirProduto = async (produto: Produto) => {
    if (!window.confirm(`Remover "${produto.nome}" do catálogo?`)) return;
    try {
      await api.removerProduto(produto.id);
      await carregarTudo();
      avisar('ok', 'Produto removido do catálogo.');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível remover o produto.');
    }
  };

  const handleMarcarEntregue = async (pedidoId: number) => {
    try {
      await api.marcarEntregue(pedidoId);
      await carregarTudo();
      avisar('ok', `Pedido #${pedidoId} marcado como entregue. O prazo de pós-venda será contado da confirmação do cliente, quando houver; caso contrário, desta data.`);
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível confirmar a entrega.');
    }
  };

  const setCodigoRastreio = (pedidoId: number, codigo: string) =>
    setCodigosRastreio((atual) => ({ ...atual, [pedidoId]: codigo }));

  const handleMarcarEnviado = async (pedidoId: number) => {
    if (pedidoEnviandoId !== null) return;
    const codigo = codigosRastreio[pedidoId]?.trim();
    if (!codigo) {
      avisar('erro', 'Informe o código de rastreio para registrar o envio.');
      return;
    }
    setPedidoEnviandoId(pedidoId);
    try {
      await api.marcarEnviado(pedidoId, codigo);
      await carregarTudo();
      setCodigoRastreio(pedidoId, '');
      avisar('ok', `Pedido #${pedidoId} marcado como enviado.`);
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível registrar o envio.');
    } finally {
      setPedidoEnviandoId(null);
    }
  };

  const handleReceberSolicitacao = async (solicitacaoId: number) => {
    try {
      await api.marcarSolicitacaoRecebida(solicitacaoId);
      await carregarTudo();
      avisar('ok', 'Recebimento da devolução registrado. Conclua a troca, o vale ou o estorno simulado.');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível registrar o recebimento.');
    }
  };

  const handleConcluirSolicitacao = async (solicitacaoId: number) => {
    try {
      const solicitacao = await api.concluirSolicitacao(solicitacaoId);
      await carregarTudo();
      const resultado = solicitacao.valorReembolsado
        ? `Estorno simulado de ${formatarMoeda(solicitacao.valorReembolsado)}, incluindo o frete.`
        : solicitacao.codigoVale
          ? `Vale ${solicitacao.codigoVale} emitido.`
          : 'Troca simulada concluída e estoque atualizado.';
      avisar('ok', resultado);
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível concluir a solicitação.');
    }
  };

  const handleCancelarPedido = async (pedido: Pedido) => {
    const aviso = pedido.status === 'PAGO'
      ? `Cancelar o pedido #${pedido.id} e registrar estorno simulado de ${formatarMoeda(pedido.valorTotal)}?`
      : `Cancelar o pedido pendente #${pedido.id} e liberar o estoque reservado?`;
    if (!window.confirm(aviso)) return;
    try {
      await api.cancelarPedidoAdmin(pedido.id);
      await carregarTudo();
      avisar('ok', `Pedido #${pedido.id} cancelado. O estoque foi liberado e, se pago, o estorno foi apenas simulado.`);
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível cancelar o pedido.');
    }
  };

  return {
    login: {
      adminLogado,
      loginEmail,
      setLoginEmail,
      loginSenha,
      setLoginSenha,
      autenticando,
      handleLoginAdmin,
    },
    dashboard: {
      handleLogoutAdmin,
      kpis,
      abaAdmin,
      setAbaAdmin,
      resumoVendas,
      formatarMoeda,
      fallbackImage: FALLBACK_IMG,
      productForm: {
        handleCriarProduto,
        novoNome,
        setNovoNome,
        novoPreco,
        setNovoPreco,
        novaCategoria,
        setNovaCategoria,
        novaComposicao,
        setNovaComposicao,
        novaImagemArquivo,
        setNovaImagemArquivo,
        imagemInputRef,
        avisar,
        novaImagemPreview,
        novasVariantes,
        setNovasVariantes,
        avisosSkuNovasVariantes,
        novaDescricao,
        setNovaDescricao,
        salvandoProduto,
        formatarMoeda,
        fallbackImage: FALLBACK_IMG,
      },
      inventory: {
        produtos,
        setProdutoEmEdicao,
        setProdutoParaVariante,
        handleExcluirProduto,
        handleAjustarEstoque,
        formatarMoeda,
      },
      sales: {
        ...vendas,
        produtos,
        carregarDados: carregarTudo,
        handleMarcarEntregue,
        handleCancelarPedido,
        handleReceberSolicitacao,
        handleConcluirSolicitacao,
        codigosRastreio,
        setCodigoRastreio,
        handleMarcarEnviado,
        pedidoEnviandoId,
        pedidoExpandidoId,
        setPedidoExpandidoId,
        formatarMoeda,
      },
    },
    editModal: {
      produtoEmEdicao,
      setProdutoEmEdicao,
      salvandoEdicao,
      handleSalvarEdicao,
      avisar,
    },
    variantModal: {
      produtoParaVariante,
      setProdutoParaVariante,
      varSku,
      setVarSku,
      avisoSkuVariante,
      varCor,
      setVarCor,
      varTamanho,
      setVarTamanho,
      varEstoque,
      setVarEstoque,
      varImagem,
      setVarImagem,
      handleAdicionarVariante,
    },
  };
}
