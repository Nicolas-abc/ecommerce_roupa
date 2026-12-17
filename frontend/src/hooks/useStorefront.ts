import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, type Pedido, type Produto, type VarianteProduto } from '../services/api';
import type { ItemSacola } from '../types/app';
import { useFavoritos } from './useFavoritos';

export type Ordenacao = 'destaques' | 'menor-preco' | 'maior-preco' | 'novidades';

/** Ordem natural dos tamanhos nos filtros (os desconhecidos vão para o fim, em ordem alfabética). */
const ORDEM_TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'Único'];
const posicaoTamanho = (tamanho: string) => {
  const posicao = ORDEM_TAMANHOS.indexOf(tamanho);
  return posicao === -1 ? ORDEM_TAMANHOS.length : posicao;
};

interface UseStorefrontOptions {
  produtos: Produto[];
  avisar: (tipo: 'ok' | 'erro', texto: string) => void;
  carregarDados: () => Promise<void>;
}

type RespostaViaCep = {
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean | string;
};

/** Tamanho e cor contam juntos: precisa existir uma variante com os dois e com estoque. */
function temVarianteEmEstoque(produto: Produto, tamanho: string, cor: string) {
  return produto.variantes.some(
    (variante) =>
      variante.quantidadeEstoque > 0 &&
      (!tamanho || variante.tamanho === tamanho) &&
      (!cor || variante.cor === cor)
  );
}

export function useStorefront({ produtos, avisar, carregarDados }: UseStorefrontOptions) {
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');
  const [busca, setBusca] = useState('');
  const [ordenacao, setOrdenacao] = useState<Ordenacao>('destaques');
  const [filtroTamanho, setFiltroTamanho] = useState('');
  const [filtroCor, setFiltroCor] = useState('');
  const [somenteFavoritos, setSomenteFavoritos] = useState(false);
  const { favoritos, ehFavorito, alternarFavorito } = useFavoritos();
  const [selecaoCard, setSelecaoCard] = useState<
    Record<number, { cor?: string; tamanho?: string }>
  >({});
  const [produtoModal, setProdutoModal] = useState<Produto | null>(null);
  const [sacolaAberta, setSacolaAberta] = useState(false);
  const [sacola, setSacola] = useState<ItemSacola[]>([]);
  const [checkoutAberto, setCheckoutAberto] = useState(false);
  const [clienteNome, setClienteNome] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');
  const [clienteCpf, setClienteCpf] = useState('');
  const [enderecoEntrega, setEnderecoEntrega] = useState({
    cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '',
  });
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [mensagemCep, setMensagemCep] = useState('');
  const [metodoPagamento, setMetodoPagamento] = useState('PIX');
  const [freteCotadoCentavos, setFreteCotadoCentavos] = useState<number | null>(null);
  const [chaveCotacaoFrete, setChaveCotacaoFrete] = useState<string | null>(null);
  const [buscandoFrete, setBuscandoFrete] = useState(false);
  const [erroFrete, setErroFrete] = useState('');
  const [processandoPedido, setProcessandoPedido] = useState(false);
  const [pedidoParaPagamento, setPedidoParaPagamento] = useState<Pedido | null>(null);
  const [revisandoPedido, setRevisandoPedido] = useState(false);
  const [erroPagamento, setErroPagamento] = useState('');
  const [confirmandoPagamento, setConfirmandoPagamento] = useState(false);

  // Quando o CEP muda para um valor incompleto, a consulta e a mensagem anteriores são
  // descartadas. O ajuste acontece durante a renderização (padrão do React para "estado que
  // depende de uma entrada"), e não dentro do efeito, para evitar uma renderização extra.
  const [cepObservado, setCepObservado] = useState<string | null>(null);
  if (cepObservado !== enderecoEntrega.cep) {
    setCepObservado(enderecoEntrega.cep);
    if (enderecoEntrega.cep.replace(/\D/g, '').length !== 8) {
      setBuscandoCep(false);
      setMensagemCep('');
    }
  }

  useEffect(() => {
    const cep = enderecoEntrega.cep.replace(/\D/g, '');
    if (cep.length !== 8) return;

    const controller = new AbortController();
    const temporizador = window.setTimeout(async () => {
      setBuscandoCep(true);
      setMensagemCep('Consultando o CEP...');
      try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
          signal: controller.signal,
        });
        if (!resposta.ok) throw new Error('Não foi possível consultar o CEP agora.');

        const dados = (await resposta.json()) as RespostaViaCep;
        if (dados.erro) throw new Error('CEP não encontrado. Você pode preencher o endereço manualmente.');

        setEnderecoEntrega((atual) => {
          if (atual.cep.replace(/\D/g, '') !== cep) return atual;
          return {
            ...atual,
            logradouro: atual.logradouro || dados.logradouro || '',
            bairro: atual.bairro || dados.bairro || '',
            cidade: atual.cidade || dados.localidade || '',
            estado: atual.estado || dados.uf || '',
          };
        });
        setMensagemCep('Endereço encontrado. Confira e complete os campos vazios, incluindo o número.');
      } catch (erro: unknown) {
        if (controller.signal.aborted) return;
        setMensagemCep(
          erro instanceof Error && erro.message.includes('CEP não encontrado')
            ? erro.message
            : 'Não foi possível consultar o CEP agora. Preencha ou confira o endereço manualmente.'
        );
      } finally {
        if (!controller.signal.aborted) setBuscandoCep(false);
      }
    }, 700);

    return () => {
      window.clearTimeout(temporizador);
      controller.abort();
    };
  }, [enderecoEntrega.cep]);

  const categorias = useMemo(
    () => ['Todas', ...new Set(produtos.map((produto) => produto.categoria))],
    [produtos]
  );
  const contagemCategorias = useMemo(() => {
    const contagem: Record<string, number> = { Todas: produtos.length };
    for (const produto of produtos) contagem[produto.categoria] = (contagem[produto.categoria] ?? 0) + 1;
    return contagem;
  }, [produtos]);

  // Tamanhos e cores oferecidos nos filtros: só os que têm estoque em alguma peça.
  const tamanhosDisponiveis = useMemo(
    () =>
      [...new Set(produtos.flatMap((produto) =>
        produto.variantes.filter((variante) => variante.quantidadeEstoque > 0).map((variante) => variante.tamanho)
      ))].sort((a, b) => posicaoTamanho(a) - posicaoTamanho(b) || a.localeCompare(b)),
    [produtos]
  );
  const coresDisponiveis = useMemo(
    () =>
      [...new Set(produtos.flatMap((produto) =>
        produto.variantes.filter((variante) => variante.quantidadeEstoque > 0).map((variante) => variante.cor)
      ))].sort((a, b) => a.localeCompare(b)),
    [produtos]
  );

  // Peças que passam pela categoria, busca e favoritos; tamanho e cor são aplicados depois,
  // para também servirem de base às quantidades mostradas em cada opção de filtro.
  const produtosBase = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return produtos.filter((produto) => {
      const correspondeCategoria =
        categoriaFiltro === 'Todas' || produto.categoria === categoriaFiltro;
      const correspondeBusca =
        !termo ||
        produto.nome.toLowerCase().includes(termo) ||
        (produto.composicaoTextil || '').toLowerCase().includes(termo) ||
        produto.categoria.toLowerCase().includes(termo);
      const correspondeFavorito = !somenteFavoritos || favoritos.includes(produto.id);
      return correspondeCategoria && correspondeBusca && correspondeFavorito;
    });
  }, [produtos, categoriaFiltro, busca, somenteFavoritos, favoritos]);

  const produtosFiltrados = useMemo(() => {
    const filtrados = !filtroTamanho && !filtroCor
      ? produtosBase
      : produtosBase.filter((produto) => temVarianteEmEstoque(produto, filtroTamanho, filtroCor));

    if (ordenacao === 'destaques') return filtrados;
    return [...filtrados].sort((a, b) => {
      if (ordenacao === 'menor-preco') return Number(a.precoBase) - Number(b.precoBase);
      if (ordenacao === 'maior-preco') return Number(b.precoBase) - Number(a.precoBase);
      return new Date(b.criadoEm).getTime() - new Date(a.criadoEm).getTime();
    });
  }, [produtosBase, filtroTamanho, filtroCor, ordenacao]);

  // Quantas peças cada opção mostraria, mantendo o outro filtro (ex.: cores dentro do tamanho escolhido).
  const contagemTamanhos = useMemo(
    () => Object.fromEntries(tamanhosDisponiveis.map((tamanho) => [
      tamanho,
      produtosBase.filter((produto) => temVarianteEmEstoque(produto, tamanho, filtroCor)).length,
    ])),
    [tamanhosDisponiveis, produtosBase, filtroCor]
  );
  const contagemCores = useMemo(
    () => Object.fromEntries(coresDisponiveis.map((cor) => [
      cor,
      produtosBase.filter((produto) => temVarianteEmEstoque(produto, filtroTamanho, cor)).length,
    ])),
    [coresDisponiveis, produtosBase, filtroTamanho]
  );

  const filtrosExtrasAtivos =
    ordenacao !== 'destaques' || Boolean(filtroTamanho) || Boolean(filtroCor) || somenteFavoritos;
  const limparFiltros = () => {
    setCategoriaFiltro('Todas');
    setBusca('');
    setOrdenacao('destaques');
    setFiltroTamanho('');
    setFiltroCor('');
    setSomenteFavoritos(false);
  };

  const obterVarianteAtiva = (produto: Produto): VarianteProduto | undefined => {
    const selecao = selecaoCard[produto.id] || {};
    const cor = selecao.cor || produto.variantes[0]?.cor;
    const tamanho =
      selecao.tamanho ||
      produto.variantes.find((variante) => variante.cor === cor && variante.quantidadeEstoque > 0)
        ?.tamanho ||
      produto.variantes.find((variante) => variante.cor === cor)?.tamanho;

    return (
      produto.variantes.find((variante) => variante.cor === cor && variante.tamanho === tamanho) ||
      produto.variantes[0]
    );
  };

  const adicionarNaSacola = (produto: Produto) => {
    const variante = obterVarianteAtiva(produto);
    if (!variante || variante.quantidadeEstoque <= 0) {
      avisar('erro', 'Esta combinação de cor e tamanho está esgotada.');
      return;
    }

    setSacola((atual) => {
      const indice = atual.findIndex((item) => item.variante.sku === variante.sku);
      if (indice >= 0) {
        const itemAtual = atual[indice];
        if (itemAtual.quantidade + 1 > variante.quantidadeEstoque) {
          avisar('erro', `Limite máximo de estoque atingido (${variante.quantidadeEstoque} un.).`);
          return atual;
        }
        const copia = [...atual];
        copia[indice] = { ...itemAtual, quantidade: itemAtual.quantidade + 1 };
        return copia;
      }

      return [
        ...atual,
        {
          produtoId: produto.id,
          nomeProduto: produto.nome,
          precoUnitario: Number(produto.precoBase),
          variante,
          quantidade: 1,
          imagemCapa: variante.imagemUrl || produto.imagemUrl,
        },
      ];
    });
    setProdutoModal(null);
    setSacolaAberta(true);
  };

  const alterarQtdSacola = (sku: string, delta: number) => {
    setSacola((atual) =>
      atual
        .map((item) => {
          if (item.variante.sku !== sku) return item;
          const quantidade = item.quantidade + delta;
          if (quantidade > item.variante.quantidadeEstoque) {
            avisar('erro', `Estoque máximo disponível: ${item.variante.quantidadeEstoque} un.`);
            return item;
          }
          return { ...item, quantidade };
        })
        .filter((item) => item.quantidade > 0)
    );
  };

  const subtotalSacola = sacola.reduce(
    (total, item) => total + item.precoUnitario * item.quantidade,
    0
  );
  const subtotalCentavos = Math.round(subtotalSacola * 100);
  const chaveAtualFrete = `${enderecoEntrega.estado}|${subtotalCentavos}`;
  const freteDisponivel = chaveCotacaoFrete === chaveAtualFrete && freteCotadoCentavos !== null;
  const freteSacola = freteDisponivel ? (freteCotadoCentavos ?? 0) / 100 : 0;
  const totalSacola = subtotalSacola + freteSacola;

  // Sempre que a UF ou o subtotal mudam, a cotação anterior é descartada e, se a UF for válida,
  // uma nova consulta começa ("Calculando..."). Mesmo padrão de ajuste durante a renderização
  // usado no CEP; o efeito abaixo só agenda a chamada à API.
  const estadoFrete = enderecoEntrega.estado.trim().toUpperCase();
  const freteConsultavel = /^[A-Z]{2}$/.test(estadoFrete) && subtotalCentavos > 0;
  const entradaFrete = `${enderecoEntrega.estado}|${subtotalCentavos}`;
  const [entradaFreteObservada, setEntradaFreteObservada] = useState<string | null>(null);
  if (entradaFreteObservada !== entradaFrete) {
    setEntradaFreteObservada(entradaFrete);
    setFreteCotadoCentavos(null);
    setChaveCotacaoFrete(null);
    setBuscandoFrete(freteConsultavel);
    setErroFrete('');
  }

  useEffect(() => {
    const estado = enderecoEntrega.estado.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(estado) || subtotalCentavos <= 0) return;

    let consultaAtiva = true;
    const chave = `${estado}|${subtotalCentavos}`;
    const temporizador = window.setTimeout(async () => {
      try {
        const freteCentavos = await api.estimarFrete(estado, subtotalCentavos);
        if (!consultaAtiva) return;
        setFreteCotadoCentavos(freteCentavos);
        setChaveCotacaoFrete(chave);
      } catch (erro: unknown) {
        if (!consultaAtiva) return;
        setErroFrete(erro instanceof Error ? erro.message : 'Não foi possível estimar o frete.');
      } finally {
        if (consultaAtiva) setBuscandoFrete(false);
      }
    }, 250);

    return () => {
      consultaAtiva = false;
      window.clearTimeout(temporizador);
    };
  }, [enderecoEntrega.estado, subtotalCentavos]);

  const finalizarCompra = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (sacola.length === 0) return;
    if (!freteDisponivel) {
      avisar('erro', erroFrete || 'Aguarde a cotação do frete antes de revisar o pedido.');
      return;
    }
    setRevisandoPedido(true);
  };

  const criarPedidoParaPagamento = async () => {
    if (sacola.length === 0) return;
    try {
      setProcessandoPedido(true);
      const pedido = await api.criarPedido({
        clienteNome,
        clienteEmail,
        clienteCpf,
        metodoPagamento,
        enderecoEntrega,
        itens: sacola.map((item) => ({
          varianteSku: item.variante.sku,
          quantidade: item.quantidade,
        })),
      });
      setPedidoParaPagamento(pedido);
      setErroPagamento('');
      avisar('ok', `Pedido #${pedido.id} criado. Agora confirme o pagamento simulado.`);
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível concluir o pedido.');
    } finally {
      setProcessandoPedido(false);
    }
  };

  const editarDadosCheckout = () => setRevisandoPedido(false);

  const cancelarPedidoPendente = async () => {
    if (!pedidoParaPagamento) return;
    try {
      setProcessandoPedido(true);
      await api.cancelarPedidoCliente(pedidoParaPagamento.id, clienteEmail);
      setPedidoParaPagamento(null);
      setErroPagamento('');
      setRevisandoPedido(false);
      avisar('ok', 'Pedido pendente cancelado. Você pode revisar e corrigir os dados antes de tentar novamente.');
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível cancelar o pedido.');
    } finally {
      setProcessandoPedido(false);
    }
  };

  const confirmarPagamentoSimulado = async () => {
    if (!pedidoParaPagamento) return;

    try {
      setConfirmandoPagamento(true);
      const pedidoPago = await api.confirmarPagamentoSimulado(
        pedidoParaPagamento.id,
        clienteEmail
      );
      setSacola([]);
      setPedidoParaPagamento(null);
      setErroPagamento('');
      setRevisandoPedido(false);
      setCheckoutAberto(false);
      setSacolaAberta(false);
      setClienteNome('');
      setClienteEmail('');
      setClienteCpf('');
      setEnderecoEntrega({ cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', estado: '' });
      await carregarDados();
      avisar(
        'ok',
        `Pedido #${pedidoPago.id} confirmado na simulação acadêmica. Nenhum pagamento real foi processado.`
      );
    } catch (erro: unknown) {
      const mensagem = erro instanceof Error ? erro.message : 'Não foi possível confirmar o pagamento.';
      setErroPagamento(mensagem.toLowerCase().includes('estoque')
        ? `${mensagem} O pedido continua pendente e o estoque não foi alterado. Cancele o pedido para voltar, revisar os dados ou remover o item sem estoque.`
        : mensagem);
      avisar('erro', erro instanceof Error ? erro.message : 'Não foi possível confirmar o pagamento.');
    } finally {
      setConfirmandoPagamento(false);
    }
  };

  return {
    categoriaFiltro,
    setCategoriaFiltro,
    busca,
    setBusca,
    categorias,
    produtosFiltrados,
    contagemCategorias,
    contagemTamanhos,
    contagemCores,
    ordenacao,
    setOrdenacao,
    filtroTamanho,
    setFiltroTamanho,
    filtroCor,
    setFiltroCor,
    somenteFavoritos,
    setSomenteFavoritos,
    tamanhosDisponiveis,
    coresDisponiveis,
    filtrosExtrasAtivos,
    limparFiltros,
    favoritos,
    ehFavorito,
    alternarFavorito,
    obterVarianteAtiva,
    selecaoCard,
    setSelecaoCard,
    produtoModal,
    setProdutoModal,
    sacolaAberta,
    setSacolaAberta,
    sacola,
    checkoutAberto,
    setCheckoutAberto,
    clienteNome,
    setClienteNome,
    clienteEmail,
    setClienteEmail,
    clienteCpf,
    setClienteCpf,
    enderecoEntrega,
    setEnderecoEntrega,
    buscandoCep,
    mensagemCep,
    metodoPagamento,
    setMetodoPagamento,
    freteDisponivel,
    buscandoFrete,
    erroFrete,
    processandoPedido,
    pedidoParaPagamento,
    revisandoPedido,
    erroPagamento,
    confirmandoPagamento,
    adicionarNaSacola,
    alterarQtdSacola,
    subtotalSacola,
    freteSacola,
    totalSacola,
    finalizarCompra,
    editarDadosCheckout,
    criarPedidoParaPagamento,
    cancelarPedidoPendente,
    confirmarPagamentoSimulado,
  };
}
