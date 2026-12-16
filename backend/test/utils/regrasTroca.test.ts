import assert from 'node:assert/strict';
import test from 'node:test';
import { trocaTemMesmoValor } from '../../src/utils/regrasTroca.js';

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
