import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useExchangePortal } from '../hooks/useExchangePortal';
import { api, type PedidoAcompanhamento, type Produto } from '../services/api';

const variante = (sku: string, cor: string, tamanho: string, quantidadeEstoque: number) =>
  ({ id: 0, sku, cor, tamanho, quantidadeEstoque, imagemUrl: null, produtoId: 0 }) as unknown as Produto['variantes'][number];

const produto = (id: number, nome: string, precoBase: number, variantes: Produto['variantes']) =>
  ({ id, nome, precoBase, categoria: 'Casacos & Blazers', ativo: true, criadoEm: '', variantes }) as Produto;

describe('opções de troca', () => {
  it('inclui a mesma peça, outras variantes do produto (mesmo com preço editado) e produtos de mesmo valor', async () => {
    const produtos = [
      produto(1, 'Casaco', 450, [variante('CAS-M', 'Preto', 'M', 3), variante('CAS-G', 'Preto', 'G', 2), variante('CAS-P', 'Preto', 'P', 0)]),
      produto(2, 'Blazer', 400, [variante('BLZ-M', 'Cinza', 'M', 1)]),
      produto(3, 'Bolsa', 200, [variante('BOL-U', 'Bege', 'Único', 5)]),
    ];
    const pedido = {
      id: 9,
      status: 'ENTREGUE',
      itens: [{ id: 77, varianteSku: 'CAS-M', nomeProduto: 'Casaco', cor: 'Preto', tamanho: 'M', quantidade: 1, precoUnitario: 400 }],
      solicitacoesTroca: [],
    } as unknown as PedidoAcompanhamento;
    vi.spyOn(api, 'consultarAcompanhamento').mockResolvedValue(pedido);

    const { result } = renderHook(() =>
      useExchangePortal({ produtos, avisar: vi.fn(), carregarDados: vi.fn(async () => {}) })
    );
    act(() => {
      result.current.setTrocaPedidoId('9');
      result.current.setTrocaEmail('ana@example.com');
    });
    await act(async () => {
      await result.current.buscarPedidoParaPosVenda();
    });
    act(() => result.current.setItemPedidoId(77));

    expect(result.current.opcoesTroca.map((opcao) => opcao.sku)).toEqual(['CAS-M', 'CAS-G', 'BLZ-M']);
    expect(result.current.opcoesTroca[0].rotulo).toContain('mesma peça');
  });
});
