import type { Pedido, SolicitacaoTroca } from '../generated/prisma/client.js';
import { AppError } from '../errors/appError.js';
import type {
  IPedidoRepository,
  PaginaPedidos,
  PedidoComDetalhes,
  ResumoPedidos,
} from '../repositories/interfaces/IPedidoRepository.js';
import { interpretarFiltroPedidos } from '../utils/filtroPedidos.js';
import type { IPedidoService, PedidoAcompanhamento } from './interfaces/IPedidoService.js';
import type { ITrocaService } from './interfaces/ITrocaService.js';
import {
  emailCorresponde,
  emailValido,
  isObjeto,
  montarAcompanhamento,
  paraIdPositivo,
  podeSerCanceladoPeloCliente,
  reservaExpirada,
  validarAcaoDoCliente,
  validarNovoPedido,
} from '../utils/regrasPedido.js';
import { SmtpEmailPedidoSender } from './email/EmailPedidoSender.js';
import type { IEmailPedidoSender } from './email/EmailPedidoSender.js';
import { NotificadorPedido } from './email/NotificadorPedido.js';
import { TrocaServiceImpl } from './TrocaServiceImpl.js';

export class PedidoServiceImpl implements IPedidoService {
  private readonly notificador: NotificadorPedido;
  private readonly trocaService: ITrocaService;

  constructor(
    private readonly pedidoRepository: IPedidoRepository,
    emailPedidoSender: IEmailPedidoSender = new SmtpEmailPedidoSender()
  ) {
    this.notificador = new NotificadorPedido(emailPedidoSender);
    this.trocaService = new TrocaServiceImpl(pedidoRepository, this.notificador);
  }

  listar(): Promise<PedidoComDetalhes[]> {
    return this.pedidoRepository.listar();
  }

  async listarPaginado(query: Record<string, unknown>): Promise<PaginaPedidos> {
    const filtro = interpretarFiltroPedidos(query);
    let { itens, total } = await this.pedidoRepository.listarPaginado(filtro);
    const totalPaginas = Math.max(1, Math.ceil(total / filtro.porPagina));
    // Página além do fim (ex.: um filtro reduziu a lista): devolve a última que existe.
    if (filtro.pagina > totalPaginas) {
      filtro.pagina = totalPaginas;
      ({ itens, total } = await this.pedidoRepository.listarPaginado(filtro));
    }
    return { itens, total, pagina: filtro.pagina, porPagina: filtro.porPagina, totalPaginas };
  }

  resumo(): Promise<ResumoPedidos> {
    return this.pedidoRepository.resumo();
  }

  async acompanhar(dados: unknown): Promise<PedidoAcompanhamento> {
    if (!isObjeto(dados)) {
      throw new AppError('Informe o número do pedido e o e-mail usado na compra.', 400);
    }

    const { pedidoId, clienteEmail } = dados;
    const id = paraIdPositivo(pedidoId);
    if (id === null || !emailValido(clienteEmail)) {
      throw new AppError('Informe um número de pedido e um e-mail válidos.', 400);
    }

    const pedido = await this.pedidoRepository.buscarParaAcompanhamento(id);
    if (!pedido || !emailCorresponde(pedido, clienteEmail)) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }
    return montarAcompanhamento(pedido);
  }

  async criar(dados: unknown): Promise<PedidoComDetalhes> {
    return this.pedidoRepository.criar(validarNovoPedido(dados));
  }

  async confirmarPagamentoSimulado(idInformado: string | undefined, dados: unknown): Promise<PedidoComDetalhes> {
    const { id, clienteEmail } = validarAcaoDoCliente(idInformado, dados);
    const pedido = await this.buscarPedidoDoCliente(id, clienteEmail);
    if (pedido.status !== 'PENDENTE_PAGAMENTO') {
      throw new AppError('Este pedido não está aguardando pagamento.', 409);
    }
    if (reservaExpirada(pedido)) {
      const pedidoCancelado = await this.pedidoRepository.cancelarPedido(id, true);
      this.notificador.notificarCancelamento(pedidoCancelado);
      throw new AppError('O prazo de 30 minutos expirou. O pedido foi cancelado e o estoque liberado.', 409);
    }

    const pedidoConfirmado = await this.pedidoRepository.confirmarPagamentoSimulado(id);
    this.notificador.enviarEmSegundoPlano(
      `Pagamento do pedido #${pedidoConfirmado.id} aprovado`,
      (sender) => sender.enviarConfirmacao(pedidoConfirmado)
    );
    return pedidoConfirmado;
  }

  async cancelarPedidoCliente(idInformado: string | undefined, dados: unknown): Promise<PedidoComDetalhes> {
    const { id, clienteEmail } = validarAcaoDoCliente(idInformado, dados);
    const pedido = await this.buscarPedidoDoCliente(id, clienteEmail);
    if (!podeSerCanceladoPeloCliente(pedido.status)) {
      throw new AppError('Este pedido só pode ser cancelado antes do envio.', 409);
    }
    const pedidoCancelado = await this.pedidoRepository.cancelarPedido(id);
    this.notificador.notificarCancelamento(pedidoCancelado);
    return pedidoCancelado;
  }

  async cancelarPedidoAdmin(idInformado: string | undefined): Promise<PedidoComDetalhes> {
    const id = this.idDoPedido(idInformado);
    const pedidoCancelado = await this.pedidoRepository.cancelarPedido(id);
    this.notificador.notificarCancelamento(pedidoCancelado);
    return pedidoCancelado;
  }

  async expirarPedidosPendentes(): Promise<number> {
    const pedidosCancelados = await this.pedidoRepository.expirarPedidosPendentes();
    for (const pedido of pedidosCancelados) {
      this.notificador.notificarAtualizacao(
        pedido,
        'Pedido cancelado por expiração',
        'O prazo de 30 minutos para aprovar o pagamento terminou. O pedido foi cancelado e o estoque reservado foi liberado.'
      );
    }
    return pedidosCancelados.length;
  }

  async marcarEntregue(idInformado: string | undefined): Promise<PedidoComDetalhes> {
    const id = this.idDoPedido(idInformado);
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
    this.notificador.notificarAtualizacao(
      resultado.pedido,
      'Pedido entregue',
      'O lojista registrou a entrega do pedido. A data foi guardada para referência do prazo de pós-venda.'
    );
    return resultado.pedido;
  }

  async marcarEnviado(idInformado: string | undefined, codigoRastreio: unknown): Promise<PedidoComDetalhes> {
    const id = this.idDoPedido(idInformado);
    if (typeof codigoRastreio !== 'string' || codigoRastreio.trim().length < 5 || codigoRastreio.trim().length > 40) {
      throw new AppError('Informe um código de rastreio entre 5 e 40 caracteres.', 400);
    }
    const pedidoEnviado = await this.pedidoRepository.marcarEnviado(id, codigoRastreio.trim());
    this.notificador.enviarEmSegundoPlano(
      `Pedido #${pedidoEnviado.id} enviado`,
      (sender) => sender.enviarAvisoEnvio(pedidoEnviado)
    );
    return pedidoEnviado;
  }

  async confirmarRecebimentoCliente(idInformado: string | undefined, dados: unknown): Promise<PedidoComDetalhes> {
    const { id, clienteEmail } = validarAcaoDoCliente(idInformado, dados);
    const pedido = await this.buscarPedidoDoCliente(id, clienteEmail);
    if (pedido.status !== 'ENTREGUE' || !pedido.entregueEm) {
      throw new AppError('Você só pode confirmar o recebimento depois que o pedido for marcado como entregue.', 409);
    }
    return this.pedidoRepository.confirmarRecebimento(id);
  }

  // Pós-venda: delegado ao TrocaServiceImpl (mesmo repositório e mesmas notificações).
  solicitarTroca(dados: unknown): Promise<SolicitacaoTroca> {
    return this.trocaService.solicitarTroca(dados);
  }

  marcarSolicitacaoRecebida(idInformado: string | undefined): Promise<SolicitacaoTroca> {
    return this.trocaService.marcarSolicitacaoRecebida(idInformado);
  }

  concluirSolicitacao(idInformado: string | undefined): Promise<SolicitacaoTroca> {
    return this.trocaService.concluirSolicitacao(idInformado);
  }

  private idDoPedido(idInformado: string | undefined): number {
    const id = paraIdPositivo(idInformado);
    if (id === null) throw new AppError('ID do pedido inválido.', 400);
    return id;
  }

  /** Busca o pedido e confere o e-mail da compra; 404 se não existir ou não corresponder. */
  private async buscarPedidoDoCliente(id: number, clienteEmail: string): Promise<Pedido> {
    const pedido = await this.pedidoRepository.buscarPorId(id);
    if (!pedido || !emailCorresponde(pedido, clienteEmail)) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }
    return pedido;
  }
}
