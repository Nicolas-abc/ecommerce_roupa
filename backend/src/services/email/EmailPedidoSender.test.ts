import assert from 'node:assert/strict';
import test from 'node:test';
import { SmtpEmailPedidoSender } from './EmailPedidoSender.js';

const chaves = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'] as const;

function comAmbienteTemporario(valores: Record<(typeof chaves)[number], string>, executar: () => void) {
  const anteriores = Object.fromEntries(chaves.map((chave) => [chave, process.env[chave]]));
  try {
    for (const chave of chaves) process.env[chave] = valores[chave];
    executar();
  } finally {
    for (const chave of chaves) {
      const valor = anteriores[chave];
      if (valor === undefined) delete process.env[chave];
      else process.env[chave] = valor;
    }
  }
}

test('permite SMTP sem autenticação quando usuário e senha estão vazios', () => {
  const sender = new SmtpEmailPedidoSender();
  comAmbienteTemporario({
    SMTP_HOST: 'mailpit', SMTP_PORT: '1025', SMTP_SECURE: 'false',
    SMTP_USER: '', SMTP_PASS: '', EMAIL_FROM: 'Loja <loja@example.test>',
  }, () => assert.equal(sender.estaConfigurado(), true));
});

test('aceita SMTP autenticado quando usuário e senha estão preenchidos juntos', () => {
  const sender = new SmtpEmailPedidoSender();
  comAmbienteTemporario({
    SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587', SMTP_SECURE: 'false',
    SMTP_USER: 'loja@example.test', SMTP_PASS: 'senha-de-teste', EMAIL_FROM: 'Loja <loja@example.test>',
  }, () => assert.equal(sender.estaConfigurado(), true));
});

test('não considera SMTP configurado se só usuário ou senha estiver preenchido', () => {
  const sender = new SmtpEmailPedidoSender();
  comAmbienteTemporario({
    SMTP_HOST: 'smtp.example.test', SMTP_PORT: '587', SMTP_SECURE: 'false',
    SMTP_USER: 'loja@example.test', SMTP_PASS: '', EMAIL_FROM: 'Loja <loja@example.test>',
  }, () => assert.equal(sender.estaConfigurado(), false));
});
