import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import { PedidoController } from '../../src/controllers/PedidoController.js';
import type { IPedidoService } from '../../src/services/interfaces/IPedidoService.js';

test('converte código de rastreio duplicado em conflito 409 com mensagem clara', async () => {
  const controller = new PedidoController({
    async marcarEnviado() { throw { code: 'P2002' }; },
  } as unknown as IPedidoService);
  const resposta: { statusCode: number; body: unknown } = { statusCode: 200, body: null };
  const response = {
    status(statusCode: number) {
      resposta.statusCode = statusCode;
      return this;
    },
    json(body: unknown) {
      resposta.body = body;
      return this;
    },
  } as unknown as Response;

  await controller.marcarEnviado(
    { params: { id: '42' }, body: { codigoRastreio: 'BR123456789' } } as unknown as Request,
    response
  );

  assert.equal(resposta.statusCode, 409);
  assert.deepEqual(resposta.body, {
    error: 'Este código de rastreio já está associado a outro pedido. Informe um código diferente.',
  });
});
