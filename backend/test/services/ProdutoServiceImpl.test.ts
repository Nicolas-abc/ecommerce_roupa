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

test('RN02: SKU que só muda em maiúsculas/minúsculas é repetição no mesmo cadastro', async () => {
  const service = new ProdutoServiceImpl(repository);

  await assert.rejects(
    service.salvarProduto({
      nome: 'Camisa',
      categoria: 'Camisas & Tops',
      precoBase: 100,
      variantes: [
        { sku: 'cam-m', cor: 'Azul', tamanho: 'M', quantidadeEstoque: 5 },
        { sku: ' CAM-M ', cor: 'Azul', tamanho: 'M', quantidadeEstoque: 5 },
      ],
    }),
    (erro: unknown) => erro instanceof Error && /CAM-M' foi repetido/.test(erro.message)
  );
});

test('RN02: consulta o banco e grava o SKU em maiúsculas', async () => {
  const consultados: string[] = [];
  let salvo: { sku: string }[] = [];
  const service = new ProdutoServiceImpl({
    ...repository,
    async findBySku(sku) {
      consultados.push(sku);
      return null;
    },
    async save(dados) {
      salvo = dados.variantes;
      return {
        id: 1,
        variantes: dados.variantes.map((v) => ({ ...v, id: v.sku, produtoId: 1, imagemUrl: null })),
      } as unknown as Awaited<ReturnType<IProdutoRepository['save']>>;
    },
  });

  await service.salvarProduto({
    nome: 'Camisa',
    categoria: 'Camisas & Tops',
    precoBase: 100,
    variantes: [{ sku: ' cam-m ', cor: 'Azul', tamanho: 'M', quantidadeEstoque: 5 }],
  });

  assert.deepEqual(consultados, ['CAM-M']);
  assert.equal(salvo[0]?.sku, 'CAM-M');
});

test('RN02: SKU já cadastrado em maiúsculas recusa a versão em minúsculas', async () => {
  const service = new ProdutoServiceImpl({
    ...repository,
    async findBySku(sku) {
      return sku === 'CAM-M' ? ({ sku } as unknown as Awaited<ReturnType<IProdutoRepository['findBySku']>>) : null;
    },
  });

  await assert.rejects(
    service.salvarProduto({
      nome: 'Camisa',
      categoria: 'Camisas & Tops',
      precoBase: 100,
      variantes: [{ sku: 'cam-m', cor: 'Azul', tamanho: 'M', quantidadeEstoque: 5 }],
    }),
    /já está em uso no catálogo/
  );
});

test('RN02: nova variante é gravada com SKU em maiúsculas', async () => {
  let skuGravado = '';
  const service = new ProdutoServiceImpl({
    ...repository,
    async findById() {
      return { id: 3, ativo: true, variantes: [] } as unknown as Awaited<ReturnType<IProdutoRepository['findById']>>;
    },
    async addVariante(_id, dados) {
      skuGravado = dados.sku;
      return { ...dados } as unknown as Awaited<ReturnType<IProdutoRepository['addVariante']>>;
    },
  });

  await service.adicionarVariante(3, { sku: 'vest-p', cor: 'Preto', tamanho: 'P', quantidadeEstoque: 2 });

  assert.equal(skuGravado, 'VEST-P');
});

test('RN03: alerta de estoque crítico considera só saldo entre 1 e 3', async () => {
  const service = new ProdutoServiceImpl({
    ...repository,
    async save(dados) {
      return {
        id: 1,
        variantes: dados.variantes.map((v) => ({ ...v, id: v.sku, produtoId: 1, imagemUrl: null })),
      } as unknown as Awaited<ReturnType<IProdutoRepository['save']>>;
    },
  });

  const { alertasEstoqueBaixo } = await service.salvarProduto({
    nome: 'Camisa',
    categoria: 'Camisas & Tops',
    precoBase: 100,
    variantes: [
      { sku: 'A-0', cor: 'Azul', tamanho: 'P', quantidadeEstoque: 0 },
      { sku: 'A-1', cor: 'Azul', tamanho: 'M', quantidadeEstoque: 1 },
      { sku: 'A-3', cor: 'Azul', tamanho: 'G', quantidadeEstoque: 3 },
      { sku: 'A-4', cor: 'Azul', tamanho: 'GG', quantidadeEstoque: 4 },
    ],
  });

  assert.deepEqual(alertasEstoqueBaixo.map((v) => v.sku), ['A-1', 'A-3']);
});
