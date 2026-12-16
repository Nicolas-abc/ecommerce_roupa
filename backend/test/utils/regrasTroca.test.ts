import assert from 'node:assert/strict';
import test from 'node:test';
import { mensagemConclusaoSolicitacao, trocaTemMesmoValor } from '../../src/utils/regrasTroca.js';

test('aceita troca por produto de mesmo valor, comparando em centavos', () => {
  assert.equal(trocaTemMesmoValor('89.90', 89.9), true);
  assert.equal(trocaTemMesmoValor(120, '120.00'), true);
});

test('recusa troca por produto de valor diferente ou inválido', () => {
  assert.equal(trocaTemMesmoValor('89.90', '89.91'), false);
  assert.equal(trocaTemMesmoValor('89.90', '150.00'), false);
  assert.equal(trocaTemMesmoValor('0', '0'), false);
  assert.equal(trocaTemMesmoValor('abc', 'abc'), false);
});

test('e-mail de troca concluída mostra as peças pelo nome, não pelo SKU', () => {
  const solicitacao = {
    codigoPostagem: 'REV-123456-BR',
    acaoDesejada: 'TROCA_TAMANHO',
    quantidade: 1,
    varianteDesejadaSku: 'CAM-AZ-G',
    pecaDevolvida: 'Camisa · Azul/M',
    pecaEnviada: 'Camisa · Azul/G',
  } as Parameters<typeof mensagemConclusaoSolicitacao>[0];

  const { titulo, detalhes } = mensagemConclusaoSolicitacao(solicitacao);

  assert.equal(titulo, 'Troca concluída');
  assert.deepEqual(detalhes, [
    'Protocolo de postagem: REV-123456-BR',
    'Peça devolvida: 1× Camisa · Azul/M',
    'Peça enviada: 1× Camisa · Azul/G',
  ]);
});
