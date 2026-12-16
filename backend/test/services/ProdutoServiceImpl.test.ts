import assert from 'node:assert/strict';
import test from 'node:test';
import type { IProdutoRepository } from '../../src/repositories/interfaces/IProdutoRepository.js';
import { ProdutoServiceImpl } from '../../src/services/ProdutoServiceImpl.js';

const repository: IProdutoRepository = {
  async findBySku() {
    return null;
  },
  async findById() {
    return null;
  },
  async save() {
    throw new Error('save não deve ser chamado neste teste');
  },
  async update() {
    throw new Error('update não deve ser chamado neste teste');
  },
  async findAll() {
    return [];
  },
  async addVariante() {
    throw new Error('addVariante não deve ser chamado neste teste');
  },
  async updateEstoque() {
    throw new Error('updateEstoque não deve ser chamado neste teste');
  },
  async delete() {},
  async findImagem() {
    return null;
  },
};

test('exige nome, categoria e preço válidos', async () => {
  const service = new ProdutoServiceImpl(repository);

  await assert.rejects(
    service.salvarProduto({
      nome: '',
      categoria: '',
      precoBase: 0,
      variantes: [],
    }),
    /Nome, categoria e preço base são obrigatórios/
  );
});

test('exige pelo menos uma variante', async () => {
  const service = new ProdutoServiceImpl(repository);

  await assert.rejects(
    service.salvarProduto({
      nome: 'Camisa',
      categoria: 'Camisas & Tops',
      precoBase: 100,
      variantes: [],
    }),
    /ao menos uma variante/
  );
});

test('rejeita quantidade de estoque negativa', async () => {
  const service = new ProdutoServiceImpl(repository);

  await assert.rejects(
    service.salvarProduto({
      nome: 'Camisa',
      categoria: 'Camisas & Tops',
      precoBase: 100,
      variantes: [
        { sku: 'CAM-001-M', cor: 'Branco', tamanho: 'M', quantidadeEstoque: -1 },
      ],
    }),
    /Todas as variantes exigem/
  );
});

test('recusa o mesmo SKU repetido em duas variantes do cadastro', async () => {
  const service = new ProdutoServiceImpl(repository);

  await assert.rejects(
    service.salvarProduto({
      nome: 'Camisa',
      categoria: 'Camisas & Tops',
      precoBase: 100,
      variantes: [
        { sku: 'CAM-001-M', cor: 'Branco', tamanho: 'M', quantidadeEstoque: 5 },
        { sku: 'cam-001-m ', cor: 'Preto', tamanho: 'M', quantidadeEstoque: 5 },
      ],
    }),
    /foi repetido em mais de uma variante/
  );
});

test('recusa SKU que já existe no catálogo', async () => {
  const service = new ProdutoServiceImpl({
    ...repository,
    async findBySku(sku: string) {
      return { id: 1, sku, cor: 'Branco', tamanho: 'M', quantidadeEstoque: 3, imagemUrl: null, produtoId: 9 } as never;
    },
  });

  await assert.rejects(
    service.salvarProduto({
      nome: 'Camisa',
      categoria: 'Camisas & Tops',
      precoBase: 100,
      variantes: [{ sku: 'CAM-001-M', cor: 'Branco', tamanho: 'M', quantidadeEstoque: 5 }],
    }),
    /já está em uso no catálogo/
  );
});

const produtoCadastrado = (ativo = true) =>
  ({ id: 7, nome: 'Camisa', descricao: null, precoBase: 100, categoria: 'Camisas & Tops', composicaoTextil: null, imagemUrl: 'http://x/foto.jpg', ativo, criadoEm: new Date(), variantes: [] }) as never;

test('edita nome, preço, categoria e textos de um produto ativo', async () => {
  const chamadas: unknown[] = [];
  const service = new ProdutoServiceImpl({
    ...repository,
    async findById() {
      return produtoCadastrado();
    },
    async update(id, dados) {
      chamadas.push({ id, dados });
      return produtoCadastrado();
    },
  });

  await service.atualizarProduto(7, {
    nome: '  Camisa Linho  ',
    precoBase: 129.9,
    categoria: 'Camisas & Tops',
    descricao: '   ',
    composicaoTextil: ' 100% linho ',
  });

  assert.deepEqual(chamadas, [{
    id: 7,
    dados: { nome: 'Camisa Linho', categoria: 'Camisas & Tops', precoBase: 129.9, descricao: null, composicaoTextil: '100% linho' },
  }]);
});

test('não edita produto excluído ou com preço inválido', async () => {
  const service = new ProdutoServiceImpl({
    ...repository,
    async findById() {
      return produtoCadastrado(false);
    },
  });

  await assert.rejects(
    service.atualizarProduto(7, { nome: 'Camisa', precoBase: 100, categoria: 'Camisas & Tops' }),
    /Produto não encontrado/
  );
  await assert.rejects(
    service.atualizarProduto(7, { nome: 'Camisa', precoBase: 0, categoria: 'Camisas & Tops' }),
    /preço base deve ser maior que zero/
  );
});
