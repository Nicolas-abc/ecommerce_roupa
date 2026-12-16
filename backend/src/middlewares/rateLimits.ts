import { rateLimit } from 'express-rate-limit';

const opcoesComuns = {
  standardHeaders: 'draft-8' as const,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.' },
};

// Pagamento simulado, cancelamento, confirmação de recebimento e trocas (contador compartilhado).
// O limite considera várias pessoas na mesma rede (ex.: Wi-Fi da faculdade) usando a loja ao mesmo tempo.
export const limitarAcoesPublicas = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 50,
});

export const limitarConsultaPedidos = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  // O acompanhamento consulta o pedido a cada 10 segundos enquanto a tela fica aberta.
  limit: 120,
});

// Só as tentativas erradas contam: entrar e sair do painel várias vezes não bloqueia o lojista.
export const limitarLoginAdmin = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
});

// Cada pedido reserva estoque por 30 minutos; o limite impede reservar o catálogo inteiro com e-mails falsos.
export const limitarCriacaoPedidos = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 30,
});

// O checkout recalcula o frete quando a UF ou a sacola mudam.
export const limitarEstimativaFrete = rateLimit({
  ...opcoesComuns,
  windowMs: 15 * 60 * 1000,
  limit: 300,
});
