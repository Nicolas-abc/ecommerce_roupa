import { useState } from 'react';

/**
 * Lista de páginas para os botões numéricos: sempre a primeira, a última
 * e as vizinhas da atual, com reticências no lugar dos saltos.
 */
export function paginasVisiveis(atual: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const paginas = new Set([1, total, atual - 1, atual, atual + 1]);
  if (atual <= 3) [2, 3, 4].forEach((p) => paginas.add(p));
  if (atual >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => paginas.add(p));
  const ordenadas = [...paginas].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const resultado: (number | '…')[] = [];
  ordenadas.forEach((p, i) => {
    if (i > 0 && p - ordenadas[i - 1] > 1) resultado.push('…');
    resultado.push(p);
  });
  return resultado;
}

/**
 * Divide uma lista em páginas. Quando `chaveFiltros` muda (busca, status,
 * datas...), volta para a primeira página; a recarga automática dos dados
 * não muda a chave, então o admin continua na página em que estava.
 */
export function usePaginacao<T>(itens: T[], porPagina: number, chaveFiltros = '') {
  const [estado, setEstado] = useState({ pagina: 1, chave: chaveFiltros });
  const totalPaginas = Math.max(1, Math.ceil(itens.length / porPagina));
  const paginaPedida = estado.chave === chaveFiltros ? estado.pagina : 1;
  const pagina = Math.min(Math.max(1, paginaPedida), totalPaginas);
  const inicio = (pagina - 1) * porPagina;

  return {
    pagina,
    totalPaginas,
    totalItens: itens.length,
    inicio,
    fim: Math.min(inicio + porPagina, itens.length),
    itensPagina: itens.slice(inicio, inicio + porPagina),
    irPara: (nova: number) => setEstado({ pagina: nova, chave: chaveFiltros }),
  };
}
