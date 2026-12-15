import { rateLimit } from 'express-rate-limit';

const opcoesComuns = {
  standardHeaders: 'draft-8' as const,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.' },
};

export const limitarAcoesPublicas = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

export const limitarConsultaPedidos = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  // O acompanhamento consulta o pedido a cada 10 segundos enquanto a tela fica aberta.
  limit: 120,
});

export const limitarLoginAdmin = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 5,
});

// Cada pedido reserva estoque por 30 minutos; o limite impede reservar o catálogo inteiro com e-mails falsos.
export const limitarCriacaoPedidos = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 10,
});

// O checkout recalcula o frete quando a UF ou a sacola mudam.
export const limitarEstimativaFrete = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 300,
});
