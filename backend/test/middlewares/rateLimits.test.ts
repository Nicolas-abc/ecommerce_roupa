import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import express from 'express';
import {
  limitarAcoesPublicas,
  limitarCriacaoPedidos,
  limitarLoginAdmin,
} from '../../src/middlewares/rateLimits.js';

/** Sobe um Express numa porta livre e devolve a URL base; o servidor é fechado ao fim do teste. */
async function servidor(t: test.TestContext, montar: (app: express.Express) => void): Promise<string> {
  const app = express();
  app.use(express.json());
  montar(app);
  const http = app.listen(0);
  await new Promise<void>((resolve) => http.once('listening', () => resolve()));
  t.after(() => new Promise<void>((resolve) => http.close(() => resolve())));
  return `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
}

test('login do painel: logins certos não gastam o limite; só as tentativas erradas contam', async (t) => {
  const url = await servidor(t, (app) => {
    app.post('/login', limitarLoginAdmin, (req, res) => {
      if (req.body?.senha === 'certa') return res.json({ ok: true });
      return res.status(401).json({ error: 'E-mail ou senha de administrador inválidos.' });
    });
  });
  const entrar = (senha: string) =>
    fetch(`${url}/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ senha }) });

  for (let i = 0; i < 15; i++) {
    assert.equal((await entrar('certa')).status, 200, `login certo nº ${i + 1}`);
  }
  for (let i = 0; i < 10; i++) {
    assert.equal((await entrar('errada')).status, 401, `tentativa errada nº ${i + 1}`);
  }
  const bloqueado = await entrar('errada');
  assert.equal(bloqueado.status, 429);
  assert.match((await bloqueado.json()).error, /Muitas tentativas/);
});

test('limites das ações do cliente e da criação de pedidos', async (t) => {
  const url = await servidor(t, (app) => {
    app.post('/acao', limitarAcoesPublicas, (_req, res) => res.json({ ok: true }));
    app.post('/pedido', limitarCriacaoPedidos, (_req, res) => res.json({ ok: true }));
  });
  const politica = async (rota: string) =>
    (await fetch(`${url}${rota}`, { method: 'POST' })).headers.get('ratelimit-policy');

  assert.match(await politica('/acao') ?? '', /"50-in-15min"/);
  assert.match(await politica('/pedido') ?? '', /"30-in-15min"/);
});
