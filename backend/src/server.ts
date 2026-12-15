import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { expirarPedidosPendentes, routes, uploadsRoutes } from './routes/index.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { uploadDirectory } from './middlewares/productImageUpload.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3333;

const requiredEnv = ['DATABASE_URL', 'ADMIN_USER', 'ADMIN_PASS'];
const missingEnv = requiredEnv.filter((name) => !process.env[name]?.trim());
if (missingEnv.length > 0) {
  throw new Error(`Variáveis de ambiente obrigatórias ausentes: ${missingEnv.join(', ')}`);
}

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');

// Em hospedagens com proxy (Render, Railway etc.), TRUST_PROXY=1 faz a API enxergar o IP real
// do visitante; sem isso, todos dividiriam o mesmo limite de tentativas.
const trustProxy = process.env.TRUST_PROXY?.trim();
if (trustProxy) {
  app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
}
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ erro: 'Origem não autorizada.' });
  }
  return next();
});
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origem não autorizada pelo CORS.'));
    },
  })
);
app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(uploadDirectory, { index: false, maxAge: '1d', fallthrough: true }));
app.use('/uploads', uploadsRoutes);

app.get('/', (_req, res) => {
  return res.status(200).json({ status: 'API Atelier Moda rodando' });
});

app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  return res.status(204).send();
});

app.use('/api', routes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  const processarExpiracoes = async () => {
    try {
      const totalExpirado = await expirarPedidosPendentes();
      if (totalExpirado > 0) console.log(`${totalExpirado} pedido(s) pendente(s) expirado(s) e estoque liberado.`);
    } catch (erro) {
      console.error('Erro ao expirar pedidos pendentes:', erro);
    }
  };
  void processarExpiracoes();
  const rotinaExpiracao = setInterval(() => void processarExpiracoes(), 60_000);
  rotinaExpiracao.unref();
});
