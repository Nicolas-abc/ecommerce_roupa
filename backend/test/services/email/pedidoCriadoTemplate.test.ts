import assert from 'node:assert/strict';
import test from 'node:test';
import { criarEmailPedidoConfirmado } from '../../../src/services/email/pedidoCriadoTemplate.js';

test('monta confirmação após pagamento com pedido, horários, itens e valores', () => {
  const email = criarEmailPedidoConfirmado({
    id: 27,
    clienteNome: 'Ana Silva',
    clienteEmail: 'ana@example.com',
    criadoEm: new Date('2026-12-14T15:00:00.000Z'),
    pagoEm: new Date('2026-12-14T16:30:00.000Z'),
    metodoPagamento: 'PIX',
    valorTotal: '124.90',
    enderecoEntrega: {
      cep: '57000000', logradouro: 'Rua das Flores', numero: '10',
      complemento: 'Apto 2', bairro: 'Centro', cidade: 'Maceió', estado: 'AL',
    },
    itens: [
      {
        nomeProduto: 'Camisa',
        cor: 'Azul',
        tamanho: 'M',
        quantidade: 1,
        precoUnitario: '100.00',
      },
    ],
  });

  assert.equal(email.destinatario, 'ana@example.com');
  assert.match(email.assunto, /#27/);
  assert.match(email.texto, /14 de dezembro de 2026 às 12:00/);
  assert.match(email.texto, /Pagamento aprovado em: 14 de dezembro de 2026 às 13:30/);
  assert.match(email.texto, /Camisa \(Azul \/ M\)/);
  assert.match(email.texto, /Frete: R\$ 24,90/);
  assert.match(email.texto, /Rua das Flores, 10, Apto 2/);
  assert.match(email.html, /Maceió\/AL/);
  assert.match(email.texto, /nenhuma cobrança real foi feita/i);
  assert.match(email.html, /Pedido confirmado/);
});

test('escapa texto vindo do cadastro antes de inserir no HTML', () => {
  const email = criarEmailPedidoConfirmado({
    id: 28,
    clienteNome: '<Ana>',
    clienteEmail: 'ana@example.com',
    criadoEm: new Date('2026-12-14T15:00:00.000Z'),
    pagoEm: new Date('2026-12-14T15:00:00.000Z'),
    metodoPagamento: 'PIX',
    valorTotal: '20.00',
    enderecoEntrega: {
      cep: '57000000', logradouro: 'Rua das Flores', numero: '10',
      bairro: 'Centro', cidade: 'Maceió', estado: 'AL',
    },
    itens: [
      {
        nomeProduto: '<Camisa>',
        cor: 'Azul & Branco',
        tamanho: 'M',
        quantidade: 1,
        precoUnitario: '20.00',
      },
    ],
  });

  assert.match(email.html, /&lt;Ana&gt;/);
  assert.match(email.html, /&lt;Camisa&gt;/);
  assert.match(email.html, /Azul &amp; Branco/);
});
