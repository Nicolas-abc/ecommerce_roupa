import nodemailer from 'nodemailer';
import type { PedidoComDetalhes } from '../../repositories/interfaces/IPedidoRepository.js';
import { criarEmailPedidoConfirmado } from './pedidoCriadoTemplate.js';
import { criarEmailPedidoEnviado } from './pedidoEnviadoTemplate.js';
import { criarEmailAtualizacaoPedido, type AtualizacaoPedidoEmail } from './atualizacaoPedidoTemplate.js';

export interface IEmailPedidoSender {
  estaConfigurado(): boolean;
  enviarConfirmacao(pedido: PedidoComDetalhes): Promise<void>;
  enviarAvisoEnvio(pedido: PedidoComDetalhes): Promise<void>;
  enviarAtualizacao(dados: AtualizacaoPedidoEmail): Promise<void>;
}

export class SmtpEmailPedidoSender implements IEmailPedidoSender {
  estaConfigurado(): boolean {
    const possuiUsuario = Boolean(process.env.SMTP_USER?.trim());
    const possuiSenha = Boolean(process.env.SMTP_PASS?.trim());
    return Boolean(
      process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_PORT?.trim() &&
      process.env.EMAIL_FROM?.trim() &&
      possuiUsuario === possuiSenha
    );
  }

  async enviarConfirmacao(pedido: PedidoComDetalhes): Promise<void> {
    if (!pedido.pagoEm) throw new Error('Não é possível enviar confirmação sem data de aprovação do pagamento.');
    const email = criarEmailPedidoConfirmado({
      id: pedido.id,
      clienteNome: pedido.clienteNome,
      clienteEmail: pedido.clienteEmail,
      criadoEm: pedido.criadoEm,
      pagoEm: pedido.pagoEm!,
      metodoPagamento: pedido.metodoPagamento,
      valorTotal: Number(pedido.valorTotal),
      enderecoEntrega: {
        cep: pedido.enderecoCep,
        logradouro: pedido.enderecoLogradouro,
        numero: pedido.enderecoNumero,
        complemento: pedido.enderecoComplemento,
        bairro: pedido.enderecoBairro,
        cidade: pedido.enderecoCidade,
        estado: pedido.enderecoEstado,
      },
      itens: pedido.itens.map((item) => ({
        nomeProduto: item.nomeProduto,
        cor: item.cor,
        tamanho: item.tamanho,
        quantidade: item.quantidade,
        precoUnitario: Number(item.precoUnitario),
      })),
    });

    await this.enviarEmail(email);
  }

  async enviarAvisoEnvio(pedido: PedidoComDetalhes): Promise<void> {
    if (!pedido.enviadoEm || !pedido.codigoRastreio) {
      throw new Error('Não é possível enviar aviso sem data de envio e código de rastreio.');
    }
    await this.enviarEmail(criarEmailPedidoEnviado({
      id: pedido.id,
      clienteNome: pedido.clienteNome,
      clienteEmail: pedido.clienteEmail,
      enviadoEm: pedido.enviadoEm,
      codigoRastreio: pedido.codigoRastreio,
    }));
  }

  async enviarAtualizacao(dados: AtualizacaoPedidoEmail): Promise<void> {
    await this.enviarEmail(criarEmailAtualizacaoPedido(dados));
  }

  private async enviarEmail(email: { destinatario: string; assunto: string; texto: string; html: string }): Promise<void> {
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT);
    const smtpUser = process.env.SMTP_USER?.trim();
    // O Google exibe a senha de app em grupos separados por espaços.
    const smtpPass = process.env.SMTP_PASS?.replace(/\s/g, '');
    const remetente = process.env.EMAIL_FROM?.trim();

    if (!smtpHost || !Number.isInteger(smtpPort) || smtpPort <= 0 || !remetente) {
      throw new Error('Configuração SMTP incompleta ou inválida.');
    }
    if (Boolean(smtpUser) !== Boolean(smtpPass)) {
      throw new Error('Preencha SMTP_USER e SMTP_PASS juntos, ou deixe ambos vazios para servidor sem autenticação.');
    }
    const auth = smtpUser && smtpPass ? { user: smtpUser, pass: smtpPass } : undefined;
    const transporte = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: process.env.SMTP_SECURE?.trim().toLowerCase() === 'true' || smtpPort === 465,
      ...(auth ? { auth } : {}),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transporte.sendMail({
      from: remetente,
      to: email.destinatario,
      subject: email.assunto,
      text: email.texto,
      html: email.html,
    });
  }
}
