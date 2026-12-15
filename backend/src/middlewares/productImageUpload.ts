import path from 'node:path';
import multer from 'multer';
import { AppError } from '../errors/appError.js';

/** Pasta de imagens antigas, gravadas em disco antes de as imagens irem para o banco. */
export const uploadDirectory = path.resolve(process.cwd(), 'uploads');

export const extensionsByMimeType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

// O arquivo fica em memória até ser validado e salvo no banco junto com o produto.
export const uploadProductImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    if (!extensionsByMimeType[file.mimetype]) {
      callback(new AppError('A imagem deve ser JPG, PNG ou WEBP.', 400));
      return;
    }
    callback(null, true);
  },
});
