import type { PedidoComDetalhes } from '../../repositories/interfaces/IPedidoRepository.js';
import { mensagemCancelamento } from '../../utils/regrasPedido.js';
import type { IEmailPedidoSender } from './EmailPedidoSender.js';

/**
 * Dispara os e-mails do pedido em segundo plano: a resposta da API não espera o envio
 * e uma falha do provedor só é registrada no log, sem desfazer a operação.
 */
export class NotificadorPedido {
  constructor(private readonly emailPedidoSender: IEmailPedidoSender) {}

  enviarEmSegundoPlano(descricao: string, envio: (sender: IEmailPedidoSender) => Promise<void>): void {
    if (!this.emailPedidoSender.estaConfigurado()) {
      console.warn(`${descricao}: SMTP não configurado; e-mail não enviado.`);
      return;
    }
    void Promise.resolve()
      .then(() => envio(this.emailPedidoSender))
      .catch((erro: unknown) => console.error(`${descricao}: e-mail não enviado.`, erro));
  }

  notificarAtualizacao(pedido: PedidoComDetalhes, titulo: string, mensagem: string, detalhes: string[] = []): void {
    this.enviarEmSegundoPlano(
      `Atualização do pedido #${pedido.id} (${titulo})`,
      (sender) => sender.enviarAtualizacao({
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

  notificarCancelamento(pedido: PedidoComDetalhes): void {
    const { titulo, mensagem, detalhes } = mensagemCancelamento(pedido);
    this.notificarAtualizacao(pedido, titulo, mensagem, detalhes);
  }
}
