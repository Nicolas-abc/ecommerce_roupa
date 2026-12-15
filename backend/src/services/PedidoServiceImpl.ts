import { randomInt } from 'node:crypto';
import type { SolicitacaoTroca } from '../generated/prisma/client.js';
import { AppError } from '../errors/appError.js';
import type {
  CriarPedidoDTO,
  IPedidoRepository,
  NovaSolicitacaoTrocaDTO,
  PedidoComDetalhes,
} from '../repositories/interfaces/IPedidoRepository.js';
import type { IPedidoService, PedidoAcompanhamento } from './interfaces/IPedidoService.js';
import { mascararCpf, validarCpf } from '../utils/cpf.js';
import { SmtpEmailPedidoSender } from './email/EmailPedidoSender.js';
import type { IEmailPedidoSender } from './email/EmailPedidoSender.js';

const METODOS_PAGAMENTO = ['PIX', 'CARTAO_CREDITO', 'BOLETO'] as const;
const ACOES_TROCA = ['TROCA_TAMANHO', 'VALE_COMPRAS', 'ARREPENDIMENTO_REEMBOLSO'] as const;

function isObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

export class PedidoServiceImpl implements IPedidoService {
  constructor(
    private readonly pedidoRepository: IPedidoRepository,
    private readonly emailPedidoSender: IEmailPedidoSender = new SmtpEmailPedidoSender()
  ) {}

  private enviarEmailEmSegundoPlano(descricao: string, envio: () => Promise<void>): void {
    if (!this.emailPedidoSender.estaConfigurado()) {
      console.warn(`${descricao}: SMTP não configurado; e-mail não enviado.`);
      return;
    }
    void Promise.resolve()
      .then(envio)
      .catch((erro: unknown) => console.error(`${descricao}: e-mail não enviado.`, erro));
  }

  private notificarAtualizacaoPedido(
    pedido: PedidoComDetalhes,
    titulo: string,
    mensagem: string,
    detalhes: string[] = []
  ): void {
    this.enviarEmailEmSegundoPlano(
      `Atualização do pedido #${pedido.id} (${titulo})`,
      () => this.emailPedidoSender.enviarAtualizacao({
        id: pedido.id,
        clienteNome: pedido.clienteNome,
        clienteEmail: pedido.clienteEmail,
        assunto: `${titulo} | Pedido #${pedido.id} | Atelier Moda`,
        titulo,
        mensagem,
        detalhes,
      })
    );
  }

  listar(): Promise<PedidoComDetalhes[]> {
    return this.pedidoRepository.listar();
  }

  async acompanhar(dados: unknown): Promise<PedidoAcompanhamento> {
    if (!isObjeto(dados)) {
      throw new AppError('Informe o número do pedido e o e-mail usado na compra.', 400);
    }

    const { pedidoId, clienteEmail } = dados;
    const id = Number(pedidoId);
    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      typeof clienteEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail.trim())
    ) {
      throw new AppError('Informe um número de pedido e um e-mail válidos.', 400);
    }

    const pedido = await this.pedidoRepository.buscarParaAcompanhamento(id);
    const emailNormalizado = clienteEmail.trim().toLowerCase();
    if (!pedido || pedido.clienteEmail.trim().toLowerCase() !== emailNormalizado) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }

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

  async criar(dados: unknown): Promise<PedidoComDetalhes> {
    if (!isObjeto(dados)) {
      throw new AppError('Dados do cliente ou itens do pedido são inválidos.', 400);
    }

    const { clienteNome, clienteEmail, clienteCpf, metodoPagamento, itens, enderecoEntrega } = dados;
    if (
      typeof clienteNome !== 'string' ||
      clienteNome.trim().length < 3 ||
      typeof clienteEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail.trim()) ||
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

    const pedidoDTO: CriarPedidoDTO = {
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

    return this.pedidoRepository.criar(pedidoDTO);
  }

  async confirmarPagamentoSimulado(
    idInformado: string | undefined,
    dados: unknown
  ): Promise<PedidoComDetalhes> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0 || !isObjeto(dados)) {
      throw new AppError('Informe um pedido válido e o e-mail usado na compra.', 400);
    }

    const { clienteEmail } = dados;
    if (
      typeof clienteEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail.trim())
    ) {
      throw new AppError('Informe um e-mail válido usado na compra.', 400);
    }

    const pedido = await this.pedidoRepository.buscarPorId(id);
    const emailNormalizado = clienteEmail.trim().toLowerCase();
    if (!pedido || pedido.clienteEmail.trim().toLowerCase() !== emailNormalizado) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }
    if (pedido.status !== 'PENDENTE_PAGAMENTO') {
      throw new AppError('Este pedido não está aguardando pagamento.', 409);
    }
    if (pedido.expiraEm && pedido.expiraEm.getTime() <= Date.now()) {
      const pedidoCancelado = await this.pedidoRepository.cancelarPedido(id, true);
      this.notificarCancelamento(pedidoCancelado);
      throw new AppError('O prazo de 30 minutos expirou. O pedido foi cancelado e o estoque liberado.', 409);
    }

    const pedidoConfirmado = await this.pedidoRepository.confirmarPagamentoSimulado(id);
    this.enviarEmailEmSegundoPlano(
      `Pagamento do pedido #${pedidoConfirmado.id} aprovado`,
      () => this.emailPedidoSender.enviarConfirmacao(pedidoConfirmado)
    );
    return pedidoConfirmado;
  }

  async cancelarPedidoCliente(idInformado: string | undefined, dados: unknown): Promise<PedidoComDetalhes> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0 || !isObjeto(dados)) {
      throw new AppError('Informe um pedido válido e o e-mail usado na compra.', 400);
    }
    const { clienteEmail } = dados;
    if (typeof clienteEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail.trim())) {
      throw new AppError('Informe um e-mail válido usado na compra.', 400);
    }
    const pedido = await this.pedidoRepository.buscarPorId(id);
    if (!pedido || pedido.clienteEmail.trim().toLowerCase() !== clienteEmail.trim().toLowerCase()) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }
    if (!['PENDENTE_PAGAMENTO', 'PAGO'].includes(pedido.status)) {
      throw new AppError('Este pedido só pode ser cancelado antes do envio.', 409);
    }
    const pedidoCancelado = await this.pedidoRepository.cancelarPedido(id);
    this.notificarCancelamento(pedidoCancelado);
    return pedidoCancelado;
  }

  async cancelarPedidoAdmin(idInformado: string | undefined): Promise<PedidoComDetalhes> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('ID do pedido inválido.', 400);
    const pedidoCancelado = await this.pedidoRepository.cancelarPedido(id);
    this.notificarCancelamento(pedidoCancelado);
    return pedidoCancelado;
  }

  async expirarPedidosPendentes(): Promise<number> {
    const pedidosCancelados = await this.pedidoRepository.expirarPedidosPendentes();
    for (const pedido of pedidosCancelados) {
      this.notificarAtualizacaoPedido(
        pedido,
        'Pedido cancelado por expiração',
        'O prazo de 30 minutos para aprovar o pagamento terminou. O pedido foi cancelado e o estoque reservado foi liberado.'
      );
    }
    return pedidosCancelados.length;
  }

  private notificarCancelamento(pedido: PedidoComDetalhes): void {
    const temEstorno = pedido.estornadoEm !== null;
    this.notificarAtualizacaoPedido(
      pedido,
      temEstorno ? 'Pedido cancelado e estorno simulado registrado' : 'Pedido cancelado',
      temEstorno
        ? 'O pedido foi cancelado antes do envio. O sistema registrou um estorno simulado do total pago, incluindo o frete.'
        : 'O pedido pendente foi cancelado e a reserva de estoque foi liberada.',
      temEstorno && pedido.valorEstornado !== null
        ? [`Valor do estorno simulado: R$ ${Number(pedido.valorEstornado).toFixed(2).replace('.', ',')}`]
        : []
    );
  }

  async marcarEntregue(idInformado: string | undefined): Promise<PedidoComDetalhes> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID do pedido inválido.', 400);
    }

    const resultado = await this.pedidoRepository.marcarEntregue(id);
    if (resultado.tipo === 'nao_encontrado') {
      throw new AppError('Pedido não encontrado.', 404);
    }
    if (resultado.tipo === 'ja_entregue') {
      throw new AppError('A entrega deste pedido já foi registrada.', 409);
    }
    if (resultado.tipo === 'estado_invalido') {
      throw new AppError('O pedido não está em um estado que permita entrega.', 409);
    }
    this.notificarAtualizacaoPedido(
      resultado.pedido,
      'Pedido entregue',
      'O lojista registrou a entrega do pedido. A data foi guardada para referência do prazo de pós-venda.'
    );
    return resultado.pedido;
  }

  async marcarEnviado(idInformado: string | undefined, codigoRastreio: unknown): Promise<PedidoComDetalhes> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('ID do pedido inválido.', 400);
    if (typeof codigoRastreio !== 'string' || codigoRastreio.trim().length < 5 || codigoRastreio.trim().length > 40) {
      throw new AppError('Informe um código de rastreio entre 5 e 40 caracteres.', 400);
    }
    const pedidoEnviado = await this.pedidoRepository.marcarEnviado(id, codigoRastreio.trim());
    this.enviarEmailEmSegundoPlano(
      `Pedido #${pedidoEnviado.id} enviado`,
      () => this.emailPedidoSender.enviarAvisoEnvio(pedidoEnviado)
    );
    return pedidoEnviado;
  }

  async confirmarRecebimentoCliente(idInformado: string | undefined, dados: unknown): Promise<PedidoComDetalhes> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0 || !isObjeto(dados)) {
      throw new AppError('Informe um pedido válido e o e-mail usado na compra.', 400);
    }
    const { clienteEmail } = dados;
    if (typeof clienteEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail.trim())) {
      throw new AppError('Informe um e-mail válido usado na compra.', 400);
    }
    const pedido = await this.pedidoRepository.buscarPorId(id);
    if (!pedido || pedido.clienteEmail.trim().toLowerCase() !== clienteEmail.trim().toLowerCase()) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }
    if (pedido.status !== 'ENTREGUE' || !pedido.entregueEm) {
      throw new AppError('Você só pode confirmar o recebimento depois que o pedido for marcado como entregue.', 409);
    }
    return this.pedidoRepository.confirmarRecebimento(id);
  }

  async marcarSolicitacaoRecebida(idInformado: string | undefined): Promise<SolicitacaoTroca> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('ID da solicitação inválido.', 400);
    const solicitacao = await this.pedidoRepository.marcarSolicitacaoRecebida(id);
    const pedido = await this.pedidoRepository.buscarParaAcompanhamento(solicitacao.pedidoId);
    if (pedido) {
      this.notificarAtualizacaoPedido(
        pedido,
        'Devolução recebida pela loja',
        'A loja registrou que recebeu o item devolvido. A solicitação será concluída pelo lojista.',
        [`Protocolo de postagem: ${solicitacao.codigoPostagem}`]
      );
    }
    return solicitacao;
  }

  async concluirSolicitacao(idInformado: string | undefined): Promise<SolicitacaoTroca> {
    const id = Number(idInformado);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('ID da solicitação inválido.', 400);
    const solicitacao = await this.pedidoRepository.concluirSolicitacao(id);
    const pedido = await this.pedidoRepository.buscarParaAcompanhamento(solicitacao.pedidoId);
    if (pedido) {
      const detalhes = [`Protocolo de postagem: ${solicitacao.codigoPostagem}`];
      let titulo = 'Solicitação de pós-venda concluída';
      let mensagem = 'A loja concluiu o atendimento da sua solicitação.';
      if (solicitacao.acaoDesejada === 'TROCA_TAMANHO') {
        titulo = 'Troca concluída';
        mensagem = 'A loja concluiu a troca da variante solicitada.';
        if (solicitacao.varianteDesejadaSku) detalhes.push(`Variante enviada: ${solicitacao.varianteDesejadaSku}`);
      } else if (solicitacao.acaoDesejada === 'VALE_COMPRAS') {
        titulo = 'Vale-compras emitido';
        mensagem = 'A loja concluiu a solicitação e emitiu um vale-compras simulado.';
        if (solicitacao.codigoVale) detalhes.push(`Código do vale: ${solicitacao.codigoVale}`);
        if (solicitacao.valorVale !== null) detalhes.push(`Valor do vale: R$ ${Number(solicitacao.valorVale).toFixed(2).replace('.', ',')}`);
      } else {
        titulo = 'Estorno simulado concluído';
        mensagem = 'A loja concluiu a devolução e registrou o estorno simulado.';
        if (solicitacao.valorReembolsado !== null) detalhes.push(`Valor registrado: R$ ${Number(solicitacao.valorReembolsado).toFixed(2).replace('.', ',')}`);
      }
      this.notificarAtualizacaoPedido(pedido, titulo, mensagem, detalhes);
    }
    return solicitacao;
  }

  async solicitarTroca(dados: unknown) {
    if (!isObjeto(dados)) {
      throw new AppError('Informe um pedido válido e um motivo com pelo menos 10 caracteres.', 400);
    }

    const { pedidoId, clienteEmail, motivo, acaoDesejada, itemPedidoId, quantidade, varianteDesejadaSku } = dados;
    const id = Number(pedidoId);
    const motivoNormalizado = typeof motivo === 'string' ? motivo.trim() : '';
    const acaoValida = typeof acaoDesejada === 'string' && ACOES_TROCA.includes(acaoDesejada as (typeof ACOES_TROCA)[number]);
    if (!Number.isInteger(id) || id <= 0 || !acaoValida) {
      throw new AppError('Informe um pedido e uma opção de pós-venda válidos.', 400);
    }
    if (acaoDesejada !== 'ARREPENDIMENTO_REEMBOLSO' && motivoNormalizado.length < 10) {
      throw new AppError('Para troca ou vale, explique o motivo com pelo menos 10 caracteres.', 400);
    }
    if (acaoDesejada !== 'ARREPENDIMENTO_REEMBOLSO' && (!Number.isInteger(Number(itemPedidoId)) || Number(itemPedidoId) <= 0)) {
      throw new AppError('Selecione qual item do pedido deseja devolver.', 400);
    }
    if (acaoDesejada !== 'ARREPENDIMENTO_REEMBOLSO' && (!Number.isInteger(Number(quantidade)) || Number(quantidade) <= 0)) {
      throw new AppError('Informe quantas unidades deseja devolver.', 400);
    }
    if (acaoDesejada === 'TROCA_TAMANHO' && (typeof varianteDesejadaSku !== 'string' || !varianteDesejadaSku.trim())) {
      throw new AppError('Selecione a cor e o tamanho desejados para a troca.', 400);
    }
    if (
      typeof clienteEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clienteEmail.trim())
    ) {
      throw new AppError('Informe um e-mail válido usado na compra.', 400);
    }
    if (
      typeof acaoDesejada !== 'string' ||
      !ACOES_TROCA.includes(acaoDesejada as (typeof ACOES_TROCA)[number])
    ) {
      throw new AppError('Ação de troca inválida.', 400);
    }

    const pedido = await this.pedidoRepository.buscarPorId(id);
    const emailNormalizado = clienteEmail.trim().toLowerCase();
    if (!pedido || pedido.clienteEmail.trim().toLowerCase() !== emailNormalizado) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }
    if (!pedido.entregueEm) {
      throw new AppError(
        'Este pedido ainda não teve a entrega confirmada. A troca só pode ser aberta após o recebimento.',
        400
      );
    }
    const inicioPrazoPosVenda = pedido.recebimentoConfirmadoEm ?? pedido.entregueEm;

    const diasDesdeEntrega = (Date.now() - inicioPrazoPosVenda.getTime()) / (1000 * 60 * 60 * 24);
    if (diasDesdeEntrega < 0) {
      throw new AppError('A data de entrega do pedido é inválida.', 409);
    }
    if (diasDesdeEntrega > 7) {
      throw new AppError(
        acaoDesejada === 'ARREPENDIMENTO_REEMBOLSO'
          ? 'O prazo de 7 dias para o direito de arrependimento expirou.'
          : 'O prazo de 7 dias da política de troca da loja expirou.',
        400
      );
    }

    const solicitacaoDTO: NovaSolicitacaoTrocaDTO = {
      pedidoId: id,
      entregueEm: pedido.entregueEm,
      motivo: motivoNormalizado,
      acaoDesejada: acaoDesejada as NovaSolicitacaoTrocaDTO['acaoDesejada'],
      ...(acaoDesejada !== 'ARREPENDIMENTO_REEMBOLSO' ? { itemPedidoId: Number(itemPedidoId) } : {}),
      ...(acaoDesejada !== 'ARREPENDIMENTO_REEMBOLSO' ? { quantidade: Number(quantidade) } : {}),
      ...(typeof varianteDesejadaSku === 'string' ? { varianteDesejadaSku: varianteDesejadaSku.trim() } : {}),
      codigoPostagem: `REV-${randomInt(100000, 1000000)}-BR`,
    };
    const solicitacao = await this.pedidoRepository.criarSolicitacaoTroca(solicitacaoDTO);
    if (!solicitacao) {
      throw new AppError('Este pedido já possui uma solicitação ou não está mais elegível.', 409);
    }
    const titulo = acaoDesejada === 'ARREPENDIMENTO_REEMBOLSO'
      ? 'Solicitação de devolução registrada'
      : acaoDesejada === 'VALE_COMPRAS'
        ? 'Solicitação de vale-compras registrada'
        : 'Solicitação de troca registrada';
    const pedidoComDetalhes = await this.pedidoRepository.buscarParaAcompanhamento(id);
    if (pedidoComDetalhes) {
      this.notificarAtualizacaoPedido(
        pedidoComDetalhes,
        titulo,
        'A loja recebeu sua solicitação. Acompanhe o andamento usando o número do pedido e o e-mail da compra.',
        [`Protocolo de postagem: ${solicitacao.codigoPostagem}`]
      );
    }
    return solicitacao;
  }
}
