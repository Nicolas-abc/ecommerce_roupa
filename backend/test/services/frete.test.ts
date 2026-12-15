import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../src/errors/appError.js';
import { calcularFreteCentavos } from '../../src/services/frete.js';

test('calcula frete acadêmico por região com origem em Maceió', () => {
  assert.equal(calcularFreteCentavos('AL', 10_000), 1_490);
  assert.equal(calcularFreteCentavos('PE', 10_000), 1_990);
  assert.equal(calcularFreteCentavos('SP', 10_000), 2_490);
  assert.equal(calcularFreteCentavos('GO', 10_000), 2_990);
  assert.equal(calcularFreteCentavos('RS', 10_000), 3_490);
  assert.equal(calcularFreteCentavos('AM', 10_000), 3_990);
});

test('oferece frete grátis no limite de R$ 299', () => {
  assert.equal(calcularFreteCentavos('AL', 29_900), 0);
  assert.equal(calcularFreteCentavos('SP', 30_000), 0);
});

test('aceita UF sem distinção de maiúsculas e minúsculas', () => {
  assert.equal(calcularFreteCentavos('al', 10_000), 1_490);
});

test('rejeita subtotal negativo ou que não seja inteiro seguro', () => {
  assert.throws(() => calcularFreteCentavos('AL', -1), AppError);
  assert.throws(() => calcularFreteCentavos('AL', 1.5), AppError);
});

test('rejeita sigla que não seja UF brasileira', () => {
  assert.throws(() => calcularFreteCentavos('XX', 10_000), /UF brasileira válida/);
});
