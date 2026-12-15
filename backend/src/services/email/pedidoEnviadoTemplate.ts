export interface PedidoEnviadoParaEmail {
  id: number;
  clienteNome: string;
  clienteEmail: string;
  enviadoEm: Date;
  codigoRastreio: string;
}

function escaparHtml(valor: string): string {
  return valor.replace(/[&<>"']/g, (caractere) => {
    const entidades: Record<string, string> = {
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    };
    return entidades[caractere] ?? caractere;
  });
}

function formatarData(data: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Maceio',
  }).format(data);
}

export function criarEmailPedidoEnviado(pedido: PedidoEnviadoParaEmail) {
  const enviadoEm = formatarData(pedido.enviadoEm);
  const nome = escaparHtml(pedido.clienteNome);
  const codigo = escaparHtml(pedido.codigoRastreio);
  return {
    destinatario: pedido.clienteEmail,
    assunto: `Pedido #${pedido.id} enviado | Atelier Moda`,
    texto: [
      `Olá, ${pedido.clienteNome}!`,
      '',
      `Seu pedido #${pedido.id} foi enviado em ${enviadoEm} (horário de Maceió).`,
      `Código de rastreio: ${pedido.codigoRastreio}`,
      'Use esse código no site da transportadora responsável pela entrega.',
      '',
      'Quando o pedido chegar, acesse “Acompanhar pedido” na loja e confirme o recebimento.',
      'O envio e o rastreio fazem parte da simulação acadêmica do Atelier Moda.',
    ].join('\n'),
    html: `<!doctype html>
<html lang="pt-BR"><body style="margin:0;background:#f5f5f4;font-family:Arial,sans-serif;color:#292524;">
  <main style="max-width:600px;margin:0 auto;padding:24px;">
    <section style="background:#fff;border:1px solid #e7e5e4;border-radius:16px;padding:28px;">
      <p style="margin:0;color:#78716c;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Atelier Moda</p>
      <h1 style="font-size:24px;font-weight:500;margin:12px 0;">Seu pedido foi enviado</h1>
      <p>Olá, ${nome}! O pedido <strong>#${pedido.id}</strong> foi enviado em ${enviadoEm} (horário de Maceió).</p>
      <p style="margin-top:24px;">Código de rastreio</p>
      <p style="font-size:20px;font-weight:bold;letter-spacing:1px;background:#f5f5f4;border-radius:8px;padding:14px;">${codigo}</p>
      <p>Use esse código no site da transportadora responsável pela entrega.</p>
      <p>Quando o pedido chegar, acesse “Acompanhar pedido” na loja e confirme o recebimento.</p>
      <p style="color:#78716c;font-size:13px;">O envio e o rastreio fazem parte da simulação acadêmica do Atelier Moda.</p>
    </section>
  </main>
</body></html>`,
  };
}
