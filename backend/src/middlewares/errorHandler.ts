import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from '../errors/appError.js';

/** Tratador de erros final da API: traduz erros conhecidos em respostas JSON. */
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    error.type === 'entity.parse.failed'
  ) {
    return res.status(400).json({ erro: 'Corpo JSON inválido.' });
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ erro: error.message });
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'LIMIT_FILE_SIZE'
  ) {
    return res.status(413).json({ erro: 'A imagem deve ter no máximo 5 MB.' });
  }
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ erro: 'Não foi possível processar o arquivo enviado.' });
  }

  console.error('Erro não tratado na API:', error);
  return res.status(500).json({ erro: 'Erro interno do servidor.' });
}
