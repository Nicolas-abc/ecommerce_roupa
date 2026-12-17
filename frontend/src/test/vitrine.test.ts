import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStorefront } from '../hooks/useStorefront';
import type { Produto } from '../services/api';

const variante = (id: number, sku: string, cor: string, tamanho: string, quantidadeEstoque: number) =>
  ({ id, sku, cor, tamanho, quantidadeEstoque, imagemUrl: null, produtoId: 0 }) as unknown as Produto['variantes'][number];

const produtos = [
  { id: 1, nome: 'Camisa Linho', precoBase: '150', categoria: 'Camisas & Tops', ativo: true, criadoEm: '2026-12-01T10:00:00Z',
    variantes: [variante(11, 'CAM-P', 'Branco', 'P', 2), variante(12, 'CAM-G', 'Azul', 'G', 0)] },
  { id: 2, nome: 'Calça Alfaiataria', precoBase: '90', categoria: 'Calças & Alfaiataria', ativo: true, criadoEm: '2026-12-10T10:00:00Z',
    variantes: [variante(21, 'CAL-G', 'Preto', 'G', 4)] },
  { id: 3, nome: 'Vestido Midi', precoBase: '300', categoria: 'Vestidos', ativo: true, criadoEm: '2026-11-20T10:00:00Z',
    variantes: [variante(31, 'VES-M', 'Azul', 'M', 1)] },
] as Produto[];

const montar = () =>
  renderHook(() => useStorefront({ produtos, avisar: vi.fn(), carregarDados: vi.fn(async () => {}) })).result;

const nomes = (lista: Produto[]) => lista.map((produto) => produto.nome);

describe('vitrine: ordenar, filtrar e favoritar', () => {
  beforeEach(() => window.localStorage.clear());

  it('ordena por preço e por novidade', () => {
    const vitrine = montar();
    act(() => vitrine.current.setOrdenacao('menor-preco'));
    expect(nomes(vitrine.current.produtosFiltrados)).toEqual(['Calça Alfaiataria', 'Camisa Linho', 'Vestido Midi']);
    act(() => vitrine.current.setOrdenacao('maior-preco'));
    expect(nomes(vitrine.current.produtosFiltrados)).toEqual(['Vestido Midi', 'Camisa Linho', 'Calça Alfaiataria']);
    act(() => vitrine.current.setOrdenacao('novidades'));
    expect(nomes(vitrine.current.produtosFiltrados)).toEqual(['Calça Alfaiataria', 'Camisa Linho', 'Vestido Midi']);
  });

  it('filtra por tamanho e cor considerando só variantes com estoque', () => {
    const vitrine = montar();
    expect(vitrine.current.tamanhosDisponiveis).toEqual(['P', 'M', 'G']);
    act(() => vitrine.current.setFiltroTamanho('G'));
    // A camisa G está esgotada, então só a calça aparece.
    expect(nomes(vitrine.current.produtosFiltrados)).toEqual(['Calça Alfaiataria']);
    act(() => {
      vitrine.current.setFiltroTamanho('');
      vitrine.current.setFiltroCor('Azul');
    });
    expect(nomes(vitrine.current.produtosFiltrados)).toEqual(['Vestido Midi']);
    act(() => vitrine.current.limparFiltros());
    expect(vitrine.current.produtosFiltrados).toHaveLength(3);
    expect(vitrine.current.filtrosExtrasAtivos).toBe(false);
  });

  it('conta quantas peças cada cor e tamanho mostraria, respeitando o outro filtro', () => {
    const vitrine = montar();
    expect(vitrine.current.contagemCores).toEqual({ Azul: 1, Branco: 1, Preto: 1 });
    act(() => vitrine.current.setFiltroTamanho('G'));
    // No G só a calça preta tem estoque (a camisa azul G está esgotada).
    expect(vitrine.current.contagemCores).toEqual({ Azul: 0, Branco: 0, Preto: 1 });
    act(() => {
      vitrine.current.setFiltroTamanho('');
      vitrine.current.setFiltroCor('Azul');
    });
    expect(vitrine.current.contagemTamanhos).toEqual({ P: 0, M: 1, G: 0 });
  });

  it('guarda favoritos no navegador e filtra por eles', () => {
    const vitrine = montar();
    act(() => vitrine.current.alternarFavorito(3));
    expect(vitrine.current.ehFavorito(3)).toBe(true);
    act(() => vitrine.current.setSomenteFavoritos(true));
    expect(nomes(vitrine.current.produtosFiltrados)).toEqual(['Vestido Midi']);
    expect(JSON.parse(window.localStorage.getItem('atelier-moda:favoritos') ?? '[]')).toEqual([3]);

    // Uma nova visita lê os favoritos salvos.
    expect(montar().current.favoritos).toEqual([3]);
  });
});
