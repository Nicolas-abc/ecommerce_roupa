export interface PedidoParaEmail {
  id: number;
  clienteNome: string;
  clienteEmail: string;
  criadoEm: Date;
  pagoEm: Date;
  metodoPagamento: string;
  valorTotal: number | string;
  enderecoEntrega: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento?: string | null;
    bairro: string;
    cidade: string;
    estado: string;
  };
  itens: Array<{
    nomeProduto: string;
    cor: string;
    tamanho: string;
    quantidade: number;
    precoUnitario: number | string;
  }>;
}

export interface EmailPreparado {
  destinatario: string;
  assunto: string;
  texto: string;
  html: string;
}

function escaparHtml(valor: string): string {
  return valor.replace(/[&<>"']/g, (caractere) => {
    const entidades: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entidades[caractere] ?? caractere;
  });
}

function paraCentavos(valor: number | string): number {
  return Math.round(Number(valor) * 100);
}

function formatarValor(centavos: number): string {
  return (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatarData(data: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'America/Maceio',
  }).format(data);
}

function formatarMetodoPagamento(metodo: string): string {
  const nomes: Record<string, string> = {
    PIX: 'PIX (simulado)',
    CARTAO_CREDITO: 'Cartão de crédito (simulado)',
    BOLETO: 'Boleto (simulado)',
  };
  return nomes[metodo] ?? 'Pagamento simulado';
}

export function criarEmailPedidoConfirmado(pedido: PedidoParaEmail): EmailPreparado {
  const nomeCliente = escaparHtml(pedido.clienteNome);
  const dataPedido = formatarData(pedido.criadoEm);
  const dataPagamento = formatarData(pedido.pagoEm);
  const itensHtml = pedido.itens
    .map((item) => {
      const variacao = `${item.cor} / ${item.tamanho}`;
      const totalItem = paraCentavos(item.precoUnitario) * item.quantidade;
      return `<tr>
        <td style="padding:12px 8px;border-bottom:1px solid #e7e5e4;">${escaparHtml(item.nomeProduto)}<br><span style="color:#78716c;font-size:12px;">${escaparHtml(variacao)}</span></td>
        <td style="padding:12px 8px;border-bottom:1px solid #e7e5e4;text-align:center;">${item.quantidade}</td>
        <td style="padding:12px 8px;border-bottom:1px solid #e7e5e4;text-align:right;">${formatarValor(totalItem)}</td>
      </tr>`;
    })
    .join('');

  const itensTexto = pedido.itens
    .map((item) => {
      const totalItem = paraCentavos(item.precoUnitario) * item.quantidade;
      return `- ${item.quantidade}x ${item.nomeProduto} (${item.cor} / ${item.tamanho}): ${formatarValor(totalItem)}`;
    })
    .join('\n');

  const subtotalCentavos = pedido.itens.reduce(
    (subtotal, item) => subtotal + paraCentavos(item.precoUnitario) * item.quantidade,
    0
  );
  const totalCentavos = paraCentavos(pedido.valorTotal);
  const freteCentavos = Math.max(totalCentavos - subtotalCentavos, 0);
  const pagamento = formatarMetodoPagamento(pedido.metodoPagamento);
  const endereco = pedido.enderecoEntrega;
  const enderecoTexto = [
    `${endereco.logradouro}, ${endereco.numero}${endereco.complemento ? `, ${endereco.complemento}` : ''}`,
    `${endereco.bairro} - ${endereco.cidade}/${endereco.estado}`,
    `CEP ${endereco.cep}`,
  ].join('\n');
  const enderecoHtml = escaparHtml(enderecoTexto).replace(/\n/g, '<br>');

  const texto = [
    `Olá, ${pedido.clienteNome}!`,
    '',
    `Recebemos seu pedido #${pedido.id}.`,
    `Pedido criado em: ${dataPedido} (horário de Maceió).`,
    `Pagamento aprovado em: ${dataPagamento} (horário de Maceió).`,
    'Status: Pedido confirmado.',
    `Pagamento: ${pagamento}.`,
    '',
    'Itens do pedido:',
    itensTexto,
    '',
    `Subtotal: ${formatarValor(subtotalCentavos)}`,
    `Frete: ${freteCentavos === 0 ? 'Grátis' : formatarValor(freteCentavos)}`,
    `Total: ${formatarValor(totalCentavos)}`,
    '',
    'Endereço de entrega:',
    enderecoTexto,
    '',
    'Este é um projeto acadêmico: o pagamento é simulado e nenhuma cobrança real foi feita.',
  ].join('\n');

  const html = `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;background:#f5f5f4;font-family:Arial,sans-serif;color:#292524;">
    <main style="max-width:600px;margin:0 auto;padding:24px;">
      <section style="background:#ffffff;border:1px solid #e7e5e4;border-radius:16px;padding:28px;">
        <p style="margin:0;color:#78716c;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Atelier Moda</p>
        <h1 style="font-size:24px;font-weight:500;margin:12px 0;">Pedido confirmado</h1>
        <p>Olá, ${nomeCliente}! Recebemos seu pedido <strong>#${pedido.id}</strong>.</p>
        <p style="color:#57534e;font-size:14px;">Pedido criado em: ${dataPedido} (horário de Maceió)</p>
        <p style="color:#57534e;font-size:14px;">Pagamento aprovado em: ${dataPagamento} (horário de Maceió)</p>
        <p style="background:#fffbeb;border-radius:8px;padding:12px;color:#92400e;font-size:13px;">Pagamento simulado para fins acadêmicos. Nenhuma cobrança real foi feita.</p>
        <h2 style="font-size:16px;margin-top:28px;">Itens do pedido</h2>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <thead><tr><th style="text-align:left;padding:8px;">Peça</th><th style="padding:8px;">Qtd.</th><th style="text-align:right;padding:8px;">Valor</th></tr></thead>
          <tbody>${itensHtml}</tbody>
        </table>
        <div style="margin-top:20px;font-size:14px;">
          <p>Subtotal: <strong>${formatarValor(subtotalCentavos)}</strong></p>
          <p>Frete: <strong>${freteCentavos === 0 ? 'Grátis' : formatarValor(freteCentavos)}</strong></p>
          <p style="font-size:18px;">Total: <strong>${formatarValor(totalCentavos)}</strong></p>
          <p>Forma de pagamento: ${pagamento}</p>
          <p>Status: Pedido confirmado</p>
          <p>Endereço de entrega:<br>${enderecoHtml}</p>
        </div>
      </section>
    </main>
  </body>
</html>`;

  return {
    destinatario: pedido.clienteEmail,
    assunto: `Confirmação do pedido #${pedido.id} | Atelier Moda`,
    texto,
    html,
  };
}
