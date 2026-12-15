import { randomBytes } from 'node:crypto';

/** Sessões do painel expiram após 8 horas sem precisar reiniciar a API. */
export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;

const activeAdminSessions = new Map<string, number>();

function removerSessoesExpiradas(agora: number): void {
  for (const [token, expiraEm] of activeAdminSessions) {
    if (expiraEm <= agora) activeAdminSessions.delete(token);
  }
}

export function createAdminSession(agora = Date.now()): string {
  removerSessoesExpiradas(agora);
  const token = randomBytes(32).toString('base64url');
  activeAdminSessions.set(token, agora + ADMIN_SESSION_TTL_MS);
  return token;
}

export function hasActiveAdminSession(token: string, agora = Date.now()): boolean {
  const expiraEm = activeAdminSessions.get(token);
  if (expiraEm === undefined) return false;
  if (expiraEm <= agora) {
    activeAdminSessions.delete(token);
    return false;
  }
  return true;
}

export function revokeAdminSession(token: string): void {
  activeAdminSessions.delete(token);
}
