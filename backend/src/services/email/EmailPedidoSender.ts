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

interface EmailMontado {
  destinatario: string;
  assunto: string;
  texto: string;
  html: string;
}

/** Separa "Nome <email@dominio>" em nome e e-mail; aceita também só o e-mail. */
export function extrairRemetente(valor: string): { nome?: string; email: string } | null {
  const texto = valor.trim();
  const comNome = /^(.*?)\s*<([^<>\s]+@[^<>\s]+\.[^<>\s]+)>$/.exec(texto);
  if (comNome?.[2]) {
    const nome = comNome[1]?.trim().replace(/^"|"$/g, '');
    return nome ? { nome, email: comNome[2] } : { email: comNome[2] };
  }
  return /^[^<>\s]+@[^<>\s]+\.[^<>\s]+$/.test(texto) ? { email: texto } : null;
}

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

/**
 * Envia por SMTP (Mailpit, Gmail etc.) ou, quando BREVO_API_KEY está definida, pela API HTTP do Brevo.
 * A API usa HTTPS (porta 443), que funciona em hospedagens que bloqueiam as portas de SMTP, como o Render grátis.
 */
export class SmtpEmailPedidoSender implements IEmailPedidoSender {
  estaConfigurado(): boolean {
    if (process.env.BREVO_API_KEY?.trim()) {
      return extrairRemetente(process.env.EMAIL_FROM ?? '') !== null;
    }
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

  private async enviarEmail(email: EmailMontado): Promise<void> {
    const brevoApiKey = process.env.BREVO_API_KEY?.trim();
    if (brevoApiKey) {
      await this.enviarPorBrevo(email, brevoApiKey);
      return;
    }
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

  private async enviarPorBrevo(email: EmailMontado, apiKey: string): Promise<void> {
    const remetente = extrairRemetente(process.env.EMAIL_FROM ?? '');
    if (!remetente) throw new Error('EMAIL_FROM inválido. Use "Nome <email@dominio>" ou só o e-mail.');

    const resposta = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: remetente.nome ? { name: remetente.nome, email: remetente.email } : { email: remetente.email },
        to: [{ email: email.destinatario }],
        subject: email.assunto,
        htmlContent: email.html,
        textContent: email.texto,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!resposta.ok) {
      const corpo = await resposta.json().catch(() => ({})) as { code?: string; message?: string };
      throw new Error(`Brevo recusou o envio (HTTP ${resposta.status}${corpo.code ? `, ${corpo.code}` : ''}): ${corpo.message ?? 'sem detalhes'}`);
    }
  }
}
