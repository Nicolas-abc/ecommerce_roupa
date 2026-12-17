import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { paginasVisiveis, usePaginacao } from '../hooks/usePaginacao';

describe('paginasVisiveis', () => {
  it('mostra todas as páginas quando são poucas', () => {
    expect(paginasVisiveis(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('usa reticências nos saltos', () => {
    expect(paginasVisiveis(1, 20)).toEqual([1, 2, 3, 4, '…', 20]);
    expect(paginasVisiveis(10, 20)).toEqual([1, '…', 9, 10, 11, '…', 20]);
    expect(paginasVisiveis(20, 20)).toEqual([1, '…', 17, 18, 19, 20]);
  });
});

describe('usePaginacao', () => {
  const itens = Array.from({ length: 25 }, (_, i) => i + 1);

  it('divide os itens e navega entre páginas', () => {
    const { result } = renderHook(() => usePaginacao(itens, 10, ''));
    expect(result.current.totalPaginas).toBe(3);
    expect(result.current.itensPagina).toEqual(itens.slice(0, 10));
    act(() => result.current.irPara(3));
    expect(result.current.itensPagina).toEqual([21, 22, 23, 24, 25]);
    expect(result.current.inicio).toBe(20);
    expect(result.current.fim).toBe(25);
  });

  it('volta para a primeira página quando os filtros mudam, mas não quando os dados recarregam', () => {
    const { result, rerender } = renderHook(
      ({ lista, chave }) => usePaginacao(lista, 10, chave),
      { initialProps: { lista: itens, chave: 'a' } }
    );
    act(() => result.current.irPara(2));
    rerender({ lista: [...itens], chave: 'a' });
    expect(result.current.pagina).toBe(2);
    rerender({ lista: itens, chave: 'b' });
    expect(result.current.pagina).toBe(1);
  });

  it('não passa da última página quando a lista encolhe', () => {
    const { result, rerender } = renderHook(({ lista }) => usePaginacao(lista, 10, ''), {
      initialProps: { lista: itens },
    });
    act(() => result.current.irPara(3));
    rerender({ lista: itens.slice(0, 12) });
    expect(result.current.pagina).toBe(2);
  });
});
