import assert from 'node:assert/strict';
import test from 'node:test';
import { extrairRemetente, SmtpEmailPedidoSender } from '../../../src/services/email/EmailPedidoSender.js';

const chaves = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM', 'BREVO_API_KEY'] as const;
type Ambiente = Partial<Record<(typeof chaves)[number], string>>;

async function comAmbienteTemporario(valores: Ambiente, executar: () => void | Promise<void>) {
  const anteriores = Object.fromEntries(chaves.map((chave) => [chave, process.env[chave]]));
  try {
    for (const chave of chaves) process.env[chave] = valores[chave] ?? '';
    await executar();
  } finally {
    for (const chave of chaves) {
      const valor = anteriores[chave];
      if (valor === undefined) delete process.env[chave];
      else process.env[chave] = valor;
    }
  }
}

test('permite SMTP sem autenticação quando usuário e senha estão vazios', async () => {
  const sender = new SmtpEmailPedidoSender();
  await comAmbienteTemporario({
    SMTP_HOST: 'mailpit', SMTP_PORT: '1025', SMTP_SECURE: 'false',
    SMTP_USER: '', SMTP_PASS: '', EMAIL_FROM: 'Loja <loja@example.test>',
  }, () => assert.equal(sender.estaConfigurado(), true));
});

test('aceita SMTP autenticado quando usuário e senha estão preenchidos juntos', async () => {
  const sender = new SmtpEmailPedidoSender();
  await comAmbienteTemporario({
    SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587', SMTP_SECURE: 'false',
    SMTP_USER: 'loja@example.test', SMTP_PASS: 'senha-de-teste', EMAIL_FROM: 'Loja <loja@example.test>',
  }, () => assert.equal(sender.estaConfigurado(), true));
});

test('não considera SMTP configurado se só usuário ou senha estiver preenchido', async () => {
  const sender = new SmtpEmailPedidoSender();
  await comAmbienteTemporario({
    SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587', SMTP_SECURE: 'false',
    SMTP_USER: 'loja@example.test', SMTP_PASS: '', EMAIL_FROM: 'Loja <loja@example.test>',
  }, () => assert.equal(sender.estaConfigurado(), false));
});

test('extrai nome e e-mail do remetente', () => {
  assert.deepEqual(extrairRemetente('Atelier Moda <loja@example.test>'), { nome: 'Atelier Moda', email: 'loja@example.test' });
  assert.deepEqual(extrairRemetente('loja@example.test'), { email: 'loja@example.test' });
  assert.equal(extrairRemetente('sem-arroba'), null);
  assert.equal(extrairRemetente(''), null);
});

test('com BREVO_API_KEY, considera configurado sem SMTP e envia pela API HTTP do Brevo', async () => {
  const sender = new SmtpEmailPedidoSender();
  const fetchOriginal = globalThis.fetch;
  let requisicao: { url: string; init: RequestInit } | undefined;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    requisicao = { url: String(url), init: init ?? {} };
    return new Response(JSON.stringify({ messageId: 'abc' }), { status: 201 });
  }) as typeof fetch;
  try {
    await comAmbienteTemporario({ BREVO_API_KEY: 'chave-de-teste', EMAIL_FROM: 'Atelier Moda <loja@example.test>' }, async () => {
      assert.equal(sender.estaConfigurado(), true);
      await sender.enviarAtualizacao({
        id: 7, clienteNome: 'Ana', clienteEmail: 'ana@example.test',
        assunto: 'Assunto', titulo: 'Título', mensagem: 'Mensagem', detalhes: [],
      });
    });
  } finally {
    globalThis.fetch = fetchOriginal;
  }
  assert.equal(requisicao?.url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal((requisicao?.init.headers as Record<string, string>)['api-key'], 'chave-de-teste');
  const corpo = JSON.parse(String(requisicao?.init.body));
  assert.deepEqual(corpo.sender, { name: 'Atelier Moda', email: 'loja@example.test' });
  assert.deepEqual(corpo.to, [{ email: 'ana@example.test' }]);
  assert.equal(corpo.subject, 'Assunto');
  assert.ok(corpo.htmlContent.includes('Ana'));
});

test('erro do Brevo vira mensagem clara no log, sem expor a chave', async () => {
  const sender = new SmtpEmailPedidoSender();
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({ code: 'unauthorized', message: 'Key not found' }), { status: 401 })) as typeof fetch;
  try {
    await comAmbienteTemporario({ BREVO_API_KEY: 'chave-secreta', EMAIL_FROM: 'loja@example.test' }, async () => {
      await assert.rejects(
        sender.enviarAtualizacao({ id: 1, clienteNome: 'A', clienteEmail: 'a@example.test', assunto: 's', titulo: 't', mensagem: 'm', detalhes: [] }),
        (erro: Error) => erro.message.includes('HTTP 401') && erro.message.includes('Key not found') && !erro.message.includes('chave-secreta')
      );
    });
  } finally {
    globalThis.fetch = fetchOriginal;
  }
});
