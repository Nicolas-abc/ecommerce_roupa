import assert from 'node:assert/strict';
import test from 'node:test';
import { criarEmailAtualizacaoPedido } from '../../../src/services/email/atualizacaoPedidoTemplate.js';

test('monta aviso de atualização com o pedido e detalhes informados', () => {
  const email = criarEmailAtualizacaoPedido({
    id: 19,
    clienteNome: 'Ana Silva',
    clienteEmail: 'ana@example.com',
    assunto: 'Pedido entregue',
    titulo: 'Pedido entregue',
    mensagem: 'O lojista registrou a entrega.',
    detalhes: ['Confirmação do cliente pendente'],
  });

  assert.equal(email.destinatario, 'ana@example.com');
  assert.match(email.assunto, /Pedido entregue/);
  assert.match(email.texto, /#19/);
  assert.match(email.texto, /Confirmação do cliente pendente/);
});

test('escapa conteúdo dinâmico antes de montar HTML', () => {
  const email = criarEmailAtualizacaoPedido({
    id: 20,
    clienteNome: '<Ana>',
    clienteEmail: 'ana@example.com',
    assunto: 'Atualização',
    titulo: '<entregue>',
    mensagem: 'Código <inseguro>',
  });

  assert.match(email.html, /&lt;Ana&gt;/);
  assert.match(email.html, /&lt;entregue&gt;/);
  assert.match(email.html, /Código &lt;inseguro&gt;/);
});
