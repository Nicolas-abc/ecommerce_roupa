import type { Request, Response } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { createAdminSession, revokeAdminSession } from '../auth/adminSession.js';

function compareSecrets(received: string, expected: string): boolean {
  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  if (receivedBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(receivedBuffer, expectedBuffer);
}

/** Login e logout do Painel Lojista (credenciais em ADMIN_USER e ADMIN_PASS). */
export class AuthController {
  login = (req: Request, res: Response): Response => {
    const { email, senha } = req.body ?? {};
    const adminUser = process.env.ADMIN_USER;
    const adminPass = process.env.ADMIN_PASS;

    if (
      typeof email === 'string' &&
      typeof senha === 'string' &&
      adminUser &&
      adminPass &&
      compareSecrets(email, adminUser) &&
      compareSecrets(senha, adminPass)
    ) {
      const token = createAdminSession();
      return res.json({ token, usuario: adminUser });
    }

    return res.status(401).json({ error: 'E-mail ou senha de administrador inválidos.' });
  };

  logout = (req: Request, res: Response): Response => {
    const token = req.headers['x-admin-token'];
    if (typeof token === 'string') {
      revokeAdminSession(token);
    }
    return res.status(204).send();
  };
}
