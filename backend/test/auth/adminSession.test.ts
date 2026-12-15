import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_SESSION_TTL_MS,
  createAdminSession,
  hasActiveAdminSession,
  revokeAdminSession,
} from '../../src/auth/adminSession.js';

test('sessão do admin é válida até expirar', () => {
  const inicio = 1_000_000;
  const token = createAdminSession(inicio);
  assert.equal(hasActiveAdminSession(token, inicio + ADMIN_SESSION_TTL_MS - 1), true);
  assert.equal(hasActiveAdminSession(token, inicio + ADMIN_SESSION_TTL_MS), false);
  assert.equal(hasActiveAdminSession(token, inicio), false);
});

test('logout revoga a sessão e token desconhecido é recusado', () => {
  const token = createAdminSession();
  assert.equal(hasActiveAdminSession(token), true);
  revokeAdminSession(token);
  assert.equal(hasActiveAdminSession(token), false);
  assert.equal(hasActiveAdminSession('token-inexistente'), false);
});
