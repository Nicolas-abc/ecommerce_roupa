export interface AtualizacaoPedidoEmail {
  id: number;
  clienteNome: string;
  clienteEmail: string;
  assunto: string;
  titulo: string;
  mensagem: string;
  detalhes?: string[];
}

function escaparHtml(valor: string): string {
  return valor.replace(/[&<>"']/g, (caractere) => {
    const entidades: Record<string, string> = {
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    };
    return entidades[caractere] ?? caractere;
  });
}

export function criarEmailAtualizacaoPedido(dados: AtualizacaoPedidoEmail) {
  const detalhes = dados.detalhes ?? [];
  return {
    destinatario: dados.clienteEmail,
    assunto: dados.assunto,
    texto: [
      `Olá, ${dados.clienteNome}!`,
      '',
      `Atualização do pedido #${dados.id}: ${dados.titulo}.`,
      dados.mensagem,
      ...(detalhes.length ? ['', ...detalhes.map((detalhe) => `- ${detalhe}`)] : []),
      '',
      'Atelier Moda — atualização simulada para fins acadêmicos.',
    ].join('\n'),
    html: `<!doctype html>
<html lang="pt-BR"><body style="margin:0;background:#f5f5f4;font-family:Arial,sans-serif;color:#292524;">
  <main style="max-width:600px;margin:0 auto;padding:24px;">
    <section style="background:#fff;border:1px solid #e7e5e4;border-radius:16px;padding:28px;">
      <p style="margin:0;color:#78716c;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Atelier Moda</p>
      <h1 style="font-size:24px;font-weight:500;margin:12px 0;">${escaparHtml(dados.titulo)}</h1>
      <p>Olá, ${escaparHtml(dados.clienteNome)}! Atualizamos o pedido <strong>#${dados.id}</strong>.</p>
      <p>${escaparHtml(dados.mensagem)}</p>
      ${detalhes.length ? `<ul>${detalhes.map((detalhe) => `<li>${escaparHtml(detalhe)}</li>`).join('')}</ul>` : ''}
      <p style="color:#78716c;font-size:13px;">Atualização simulada para fins acadêmicos.</p>
    </section>
  </main>
</body></html>`,
  };
}
