import { AppError } from '../errors/appError.js';
import type { CriarPedidoDTO, PedidoComDetalhes } from '../repositories/interfaces/IPedidoRepository.js';
import type { PedidoAcompanhamento } from '../services/interfaces/IPedidoService.js';
import { mascararCpf, validarCpf } from './cpf.js';

/** Regras puras de pedido: validação de entrada, prazos e textos. Não acessam banco nem e-mail. */

const METODOS_PAGAMENTO = ['PIX', 'CARTAO_CREDITO', 'BOLETO'] as const;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

export function emailValido(valor: unknown): valor is string {
  return typeof valor === 'string' && REGEX_EMAIL.test(valor.trim());
}

/** Converte o id recebido (rota ou corpo) em inteiro positivo; null se for inválido. */
export function paraIdPositivo(valor: unknown): number | null {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** O e-mail informado pelo cliente é o mesmo da compra (sem diferenciar maiúsculas e espaços)? */
export function emailCorresponde(pedido: { clienteEmail: string } | null, clienteEmail: string): boolean {
  return pedido !== null && pedido.clienteEmail.trim().toLowerCase() === clienteEmail.trim().toLowerCase();
}

/** A reserva de 30 minutos do pedido pendente já terminou? */
export function reservaExpirada(pedido: { expiraEm: Date | null }, agora = Date.now()): boolean {
  return pedido.expiraEm !== null && pedido.expiraEm.getTime() <= agora;
}

export function podeSerCanceladoPeloCliente(status: string): boolean {
  return ['PENDENTE_PAGAMENTO', 'PAGO'].includes(status);
}

export function formatarReais(valor: unknown): string {
  return `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;
}

/** Valida e normaliza o corpo de criação de pedido (mesma ordem de checagens e mensagens de sempre). */
export function validarNovoPedido(dados: unknown): CriarPedidoDTO {
  if (!isObjeto(dados)) {
    throw new AppError('Dados do cliente ou itens do pedido são inválidos.', 400);
  }

  const { clienteNome, clienteEmail, clienteCpf, metodoPagamento, itens, enderecoEntrega } = dados;
  if (
    typeof clienteNome !== 'string' ||
    clienteNome.trim().length < 3 ||
    !emailValido(clienteEmail) ||
    typeof clienteCpf !== 'string' ||
    !validarCpf(clienteCpf) ||
    !isObjeto(enderecoEntrega) ||
    !Array.isArray(itens) ||
    itens.length === 0
  ) {
    throw new AppError('Dados do cliente ou itens do pedido são inválidos.', 400);
  }

  const { cep, logradouro, numero, complemento, bairro, cidade, estado } = enderecoEntrega;
  if (
    typeof cep !== 'string' || !/^\d{8}$/.test(cep.replace(/\D/g, '')) ||
    typeof logradouro !== 'string' || logradouro.trim().length < 3 ||
    typeof numero !== 'string' || !numero.trim() ||
    (complemento !== undefined && typeof complemento !== 'string') ||
    typeof bairro !== 'string' || bairro.trim().length < 2 ||
    typeof cidade !== 'string' || cidade.trim().length < 2 ||
    typeof estado !== 'string' || !/^[A-Za-z]{2}$/.test(estado.trim())
  ) {
    throw new AppError('Informe um endereço de entrega válido, incluindo CEP e estado.', 400);
  }

  if (itens.length > 50) {
    throw new AppError('O pedido deve conter entre 1 e 50 itens.', 400);
  }

  const itensNormalizados = new Map<string, number>();
  for (const item of itens) {
    if (
      !isObjeto(item) ||
      typeof item.varianteSku !== 'string' ||
      !item.varianteSku.trim() ||
      typeof item.quantidade !== 'number' ||
      !Number.isInteger(item.quantidade) ||
      item.quantidade <= 0 ||
      item.quantidade > 100
    ) {
      throw new AppError('Cada item deve informar um SKU válido e uma quantidade entre 1 e 100.', 400);
    }

    const sku = item.varianteSku.trim();
    const quantidadeTotal = (itensNormalizados.get(sku) ?? 0) + item.quantidade;
    if (quantidadeTotal > 100) {
      throw new AppError('Quantidade máxima por produto excedida.', 400);
    }
    itensNormalizados.set(sku, quantidadeTotal);
  }

  if (
    typeof metodoPagamento !== 'string' ||
    !METODOS_PAGAMENTO.includes(metodoPagamento as (typeof METODOS_PAGAMENTO)[number])
  ) {
    throw new AppError('Método de pagamento inválido.', 400);
  }

  return {
    clienteNome: clienteNome.trim(),
    clienteEmail: clienteEmail.trim().toLowerCase(),
    clienteCpf: mascararCpf(clienteCpf),
    metodoPagamento: metodoPagamento as CriarPedidoDTO['metodoPagamento'],
    enderecoEntrega: {
      cep: cep.replace(/\D/g, ''),
      logradouro: logradouro.trim(),
      numero: numero.trim(),
      ...(typeof complemento === 'string' && complemento.trim()
        ? { complemento: complemento.trim() }
        : {}),
      bairro: bairro.trim(),
      cidade: cidade.trim(),
      estado: estado.trim().toUpperCase(),
    },
    itens: Array.from(itensNormalizados, ([varianteSku, quantidade]) => ({
      varianteSku,
      quantidade,
    })),
  };
}

/**
 * Valida o par "pedido da rota + e-mail da compra" usado nas ações do cliente
 * (pagamento simulado, cancelamento e confirmação de recebimento).
 */
export function validarAcaoDoCliente(idInformado: string | undefined, dados: unknown): { id: number; clienteEmail: string } {
  const id = paraIdPositivo(idInformado);
  if (id === null || !isObjeto(dados)) {
    throw new AppError('Informe um pedido válido e o e-mail usado na compra.', 400);
  }
  const { clienteEmail } = dados;
  if (!emailValido(clienteEmail)) {
    throw new AppError('Informe um e-mail válido usado na compra.', 400);
  }
  return { id, clienteEmail };
}

/** Dados que o cliente pode ver ao acompanhar o pedido (sem CPF e com valores numéricos). */
export function montarAcompanhamento(pedido: PedidoComDetalhes): PedidoAcompanhamento {
  return {
    id: pedido.id,
    status: pedido.status,
    valorTotal: Number(pedido.valorTotal),
    valorFrete: Number(pedido.valorFrete),
    enderecoEntrega: {
      cep: pedido.enderecoCep,
      logradouro: pedido.enderecoLogradouro,
      numero: pedido.enderecoNumero,
      complemento: pedido.enderecoComplemento ?? null,
      bairro: pedido.enderecoBairro,
      cidade: pedido.enderecoCidade,
      estado: pedido.enderecoEstado,
    },
    criadoEm: pedido.criadoEm,
    pagoEm: pedido.pagoEm,
    canceladoEm: pedido.canceladoEm,
    expiraEm: pedido.expiraEm,
    enviadoEm: pedido.enviadoEm,
    codigoRastreio: pedido.codigoRastreio,
    estornadoEm: pedido.estornadoEm,
    valorEstornado: pedido.valorEstornado === null ? null : Number(pedido.valorEstornado),
    entregueEm: pedido.entregueEm,
    recebimentoConfirmadoEm: pedido.recebimentoConfirmadoEm,
    itens: pedido.itens.map((item) => ({
      id: item.id,
      varianteSku: item.varianteSku,
      nomeProduto: item.nomeProduto,
      cor: item.cor,
      tamanho: item.tamanho,
      quantidade: item.quantidade,
      precoUnitario: Number(item.precoUnitario),
    })),
    solicitacoesTroca: pedido.solicitacoesTroca.map((solicitacao) => ({
      id: solicitacao.id,
      acaoDesejada: solicitacao.acaoDesejada,
      codigoPostagem: solicitacao.codigoPostagem,
      status: solicitacao.status,
      itemPedidoId: solicitacao.itemPedidoId,
      quantidade: solicitacao.quantidade,
      varianteDesejadaSku: solicitacao.varianteDesejadaSku,
      recebidoEm: solicitacao.recebidoEm,
      concluidaEm: solicitacao.concluidaEm,
      valorReembolsado: solicitacao.valorReembolsado === null ? null : Number(solicitacao.valorReembolsado),
      valorVale: solicitacao.valorVale === null ? null : Number(solicitacao.valorVale),
      codigoVale: solicitacao.codigoVale,
      criadoEm: solicitacao.criadoEm,
    })),
  };
}

/** Título, mensagem e detalhes do e-mail de cancelamento (com ou sem estorno simulado). */
export function mensagemCancelamento(pedido: PedidoComDetalhes): { titulo: string; mensagem: string; detalhes: string[] } {
  const temEstorno = pedido.estornadoEm !== null;
  return {
    titulo: temEstorno ? 'Pedido cancelado e estorno simulado registrado' : 'Pedido cancelado',
    mensagem: temEstorno
      ? 'O pedido foi cancelado antes do envio. O sistema registrou um estorno simulado do total pago, incluindo o frete.'
      : 'O pedido pendente foi cancelado e a reserva de estoque foi liberada.',
    detalhes: temEstorno && pedido.valorEstornado !== null
      ? [`Valor do estorno simulado: ${formatarReais(pedido.valorEstornado)}`]
      : [],
  };
}
