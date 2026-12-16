export const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80';

export function formatarMoeda(valor: number | string) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Categorias oferecidas no cadastro e na edição de peças. */
export const CATEGORIAS_PRODUTO = [
  'Camisas & Tops',
  'Calças & Alfaiataria',
  'Vestidos',
  'Casacos & Blazers',
  'Acessórios',
];
