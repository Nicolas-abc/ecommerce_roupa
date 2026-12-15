import assert from 'node:assert/strict';
import test from 'node:test';
import { criarEmailPedidoEnviado } from '../../../src/services/email/pedidoEnviadoTemplate.js';

test('monta aviso de envio com pedido, rastreio e instrução para o cliente', () => {
  const email = criarEmailPedidoEnviado({
    id: 42,
    clienteNome: 'Ana Silva',
    clienteEmail: 'ana@example.com',
    enviadoEm: new Date('2026-12-14T15:00:00.000Z'),
    codigoRastreio: 'BR123456789',
  });

  assert.equal(email.destinatario, 'ana@example.com');
  assert.match(email.assunto, /#42/);
  assert.match(email.texto, /BR123456789/);
  assert.match(email.texto, /transportadora/);
  assert.match(email.html, /confirme o recebimento/);
});

test('escapa o nome e o código de rastreio no HTML', () => {
  const email = criarEmailPedidoEnviado({
    id: 43,
    clienteNome: '<Ana>',
    clienteEmail: 'ana@example.com',
    enviadoEm: new Date('2026-12-14T15:00:00.000Z'),
    codigoRastreio: '<script>',
  });

  assert.match(email.html, /&lt;Ana&gt;/);
  assert.match(email.html, /&lt;script&gt;/);
});
