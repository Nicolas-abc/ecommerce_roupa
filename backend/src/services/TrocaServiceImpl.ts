import { randomInt } from 'node:crypto';
import type { SolicitacaoTroca } from '../generated/prisma/client.js';
import { AppError } from '../errors/appError.js';
import type { IPedidoRepository, NovaSolicitacaoTrocaDTO } from '../repositories/interfaces/IPedidoRepository.js';
import { emailCorresponde, paraIdPositivo } from '../utils/regrasPedido.js';
import {
  mensagemConclusaoSolicitacao,
  tituloSolicitacaoRegistrada,
  validarSolicitacaoTroca,
  verificarPrazoPosVenda,
} from '../utils/regrasTroca.js';
import type { NotificadorPedido } from './email/NotificadorPedido.js';
import type { ITrocaService } from './interfaces/ITrocaService.js';

export class TrocaServiceImpl implements ITrocaService {
  constructor(
    private readonly pedidoRepository: IPedidoRepository,
    private readonly notificador: NotificadorPedido
  ) {}

  async solicitarTroca(dados: unknown): Promise<SolicitacaoTroca> {
    const solicitacaoValidada = validarSolicitacaoTroca(dados);
    const { pedidoId, clienteEmail, acaoDesejada } = solicitacaoValidada;

    const pedido = await this.pedidoRepository.buscarPorId(pedidoId);
    if (!pedido || !emailCorresponde(pedido, clienteEmail)) {
      throw new AppError('Pedido não encontrado ou os dados informados não correspondem.', 404);
    }
    const entregueEm = verificarPrazoPosVenda(pedido, acaoDesejada);

    const solicitacaoDTO: NovaSolicitacaoTrocaDTO = {
      pedidoId,
      entregueEm,
      motivo: solicitacaoValidada.motivo,
      acaoDesejada,
      ...(solicitacaoValidada.itemPedidoId !== undefined ? { itemPedidoId: solicitacaoValidada.itemPedidoId } : {}),
      ...(solicitacaoValidada.quantidade !== undefined ? { quantidade: solicitacaoValidada.quantidade } : {}),
      ...(solicitacaoValidada.varianteDesejadaSku !== undefined
        ? { varianteDesejadaSku: solicitacaoValidada.varianteDesejadaSku }
        : {}),
      codigoPostagem: `REV-${randomInt(100000, 1000000)}-BR`,
    };
    const solicitacao = await this.pedidoRepository.criarSolicitacaoTroca(solicitacaoDTO);
    if (!solicitacao) {
      throw new AppError('Este pedido já possui uma solicitação ou não está mais elegível.', 409);
    }
    const pedidoComDetalhes = await this.pedidoRepository.buscarParaAcompanhamento(pedidoId);
    if (pedidoComDetalhes) {
      this.notificador.notificarAtualizacao(
        pedidoComDetalhes,
        tituloSolicitacaoRegistrada(acaoDesejada),
        'A loja recebeu sua solicitação. Acompanhe o andamento usando o número do pedido e o e-mail da compra.',
        [`Protocolo de postagem: ${solicitacao.codigoPostagem}`]
      );
    }
    return solicitacao;
  }

  async marcarSolicitacaoRecebida(idInformado: string | undefined): Promise<SolicitacaoTroca> {
    const id = paraIdPositivo(idInformado);
    if (id === null) throw new AppError('ID da solicitação inválido.', 400);
    const solicitacao = await this.pedidoRepository.marcarSolicitacaoRecebida(id);
    const pedido = await this.pedidoRepository.buscarParaAcompanhamento(solicitacao.pedidoId);
    if (pedido) {
      this.notificador.notificarAtualizacao(
        pedido,
        'Devolução recebida pela loja',
        'A loja registrou que recebeu o item devolvido. A solicitação será concluída pelo lojista.',
        [`Protocolo de postagem: ${solicitacao.codigoPostagem}`]
      );
    }
    return solicitacao;
  }

  async concluirSolicitacao(idInformado: string | undefined): Promise<SolicitacaoTroca> {
    const id = paraIdPositivo(idInformado);
    if (id === null) throw new AppError('ID da solicitação inválido.', 400);
    const solicitacao = await this.pedidoRepository.concluirSolicitacao(id);
    const pedido = await this.pedidoRepository.buscarParaAcompanhamento(solicitacao.pedidoId);
    if (pedido) {
      const { titulo, mensagem, detalhes } = mensagemConclusaoSolicitacao(solicitacao);
      this.notificador.notificarAtualizacao(pedido, titulo, mensagem, detalhes);
    }
    return solicitacao;
  }
}
