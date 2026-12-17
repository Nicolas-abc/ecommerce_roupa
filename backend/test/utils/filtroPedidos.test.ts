import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../../src/errors/appError.js';
import { POR_PAGINA_MAXIMO, interpretarFiltroPedidos } from '../../src/utils/filtroPedidos.js';

test('usa página 1 e 10 por página quando nada é informado', () => {
  assert.deepEqual(interpretarFiltroPedidos({}), {
    pagina: 1,
    porPagina: 10,
    busca: '',
    status: null,
    desde: null,
    ate: null,
  });
});

test('limita o tamanho da página e ignora status TODOS', () => {
  const filtro = interpretarFiltroPedidos({ pagina: '3', porPagina: '999', status: 'TODOS', busca: '  Ana  ' });
  assert.equal(filtro.pagina, 3);
  assert.equal(filtro.porPagina, POR_PAGINA_MAXIMO);
  assert.equal(filtro.status, null);
  assert.equal(filtro.busca, 'Ana');
});

test('datas valem o dia inteiro no horário de Brasília', () => {
  const filtro = interpretarFiltroPedidos({ dataInicial: '2026-12-01', dataFinal: '2026-12-31' });
  assert.equal(filtro.desde?.toISOString(), '2026-12-01T03:00:00.000Z');
  assert.equal(filtro.ate?.toISOString(), '2027-01-01T03:00:00.000Z');
});

test('recusa status, data ou página inválidos', () => {
  assert.throws(() => interpretarFiltroPedidos({ status: 'QUALQUER' }), AppError);
  assert.throws(() => interpretarFiltroPedidos({ dataInicial: '01/12/2026' }), AppError);
  assert.throws(() => interpretarFiltroPedidos({ pagina: '-1' }), AppError);
});
