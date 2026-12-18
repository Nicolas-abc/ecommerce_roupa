import { AppError } from '../errors/appError.js';
import type { VarianteProduto } from '../generated/prisma/client.js';
import type {
  AtualizarProdutoDTO,
  CriarProdutoDTO,
  ImagemArmazenada,
  IProdutoRepository,
  NovaVarianteDTO,
  ProdutoComVariantes,
} from '../repositories/interfaces/IProdutoRepository.js';
import type { IProdutoService, ResultadoCriacaoProduto } from './interfaces/IProdutoService.js';

/** RN02: SKUs são comparados e gravados sem espaços nas pontas e em maiúsculas. */
export function normalizarSku(sku: string): string {
  return sku.trim().toUpperCase();
}

/** RN03: estoque crítico é saldo entre 1 e 3; saldo 0 é esgotado, não crítico. */
export function estoqueCritico(quantidade: number): boolean {
  return quantidade > 0 && quantidade <= 3;
}

export class ProdutoServiceImpl implements IProdutoService {
  constructor(private readonly produtoRepository: IProdutoRepository) {}

  async salvarProduto(dados: CriarProdutoDTO): Promise<ResultadoCriacaoProduto> {
    if (
      typeof dados.nome !== 'string' ||
      dados.nome.trim().length < 2 ||
      typeof dados.categoria !== 'string' ||
      dados.categoria.trim().length < 2 ||
      dados.precoBase == null
    ) {
      throw new AppError('Nome, categoria e preço base são obrigatórios.', 400);
    }

    const precoBase = Number(dados.precoBase);
    if (!Number.isFinite(precoBase) || precoBase <= 0) {
      throw new AppError('O preço base deve ser maior que zero.', 400);
    }

    if (!Array.isArray(dados.variantes) || dados.variantes.length === 0) {
      throw new AppError('O produto precisa ter ao menos uma variante (SKU) cadastrada.', 400);
    }

    const skusNoCadastro = new Set<string>();
    const variantesNormalizadas: CriarProdutoDTO['variantes'] = [];
    for (const v of dados.variantes) {
      if (
        typeof v.sku !== 'string' ||
        v.sku.trim().length < 2 ||
        typeof v.cor !== 'string' ||
        v.cor.trim().length < 2 ||
        typeof v.tamanho !== 'string' ||
        v.tamanho.trim().length < 1 ||
        !Number.isInteger(v.quantidadeEstoque) ||
        v.quantidadeEstoque < 0 ||
        v.quantidadeEstoque > 100000
      ) {
        throw new AppError('Todas as variantes exigem SKU, cor, tamanho e estoque válido.', 400);
      }

      // RN02: o SKU é sempre gravado em maiúsculas, então "cam-m" e "CAM-M" são o mesmo código.
      const skuNormalizado = normalizarSku(v.sku);
      if (skusNoCadastro.has(skuNormalizado)) {
        throw new AppError(`O código SKU '${skuNormalizado}' foi repetido em mais de uma variante.`, 409);
      }
      skusNoCadastro.add(skuNormalizado);

      const skuExistente = await this.produtoRepository.findBySku(skuNormalizado);
      if (skuExistente) {
        throw new AppError(`O código SKU '${skuNormalizado}' já está em uso no catálogo.`, 409);
      }
      variantesNormalizadas.push({ ...v, sku: skuNormalizado });
    }

    const produto = await this.produtoRepository.save({ ...dados, variantes: variantesNormalizadas });
    const alertasEstoqueBaixo = produto.variantes.filter((v) => estoqueCritico(v.quantidadeEstoque));

    return { produto, alertasEstoqueBaixo };
  }

  async atualizarProduto(id: number, dados: AtualizarProdutoDTO): Promise<ProdutoComVariantes> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('ID do produto inválido.', 400);
    }
    if (
      typeof dados.nome !== 'string' ||
      dados.nome.trim().length < 2 ||
      typeof dados.categoria !== 'string' ||
      dados.categoria.trim().length < 2 ||
      dados.precoBase == null
    ) {
      throw new AppError('Nome, categoria e preço base são obrigatórios.', 400);
    }
    const precoBase = Number(dados.precoBase);
    if (!Number.isFinite(precoBase) || precoBase <= 0) {
      throw new AppError('O preço base deve ser maior que zero.', 400);
    }

    const produto = await this.produtoRepository.findById(id);
    if (!produto || !produto.ativo) {
      throw new AppError('Produto não encontrado.', 404);
    }

    const textoOpcional = (valor: unknown) =>
      typeof valor === 'string' && valor.trim() ? valor.trim() : null;

    return this.produtoRepository.update(id, {
      nome: dados.nome.trim(),
      categoria: dados.categoria.trim(),
      precoBase,
      descricao: textoOpcional(dados.descricao),
      composicaoTextil: textoOpcional(dados.composicaoTextil),
      ...(dados.imagemUrl ? { imagemUrl: dados.imagemUrl } : {}),
      ...(dados.imagem ? { imagem: dados.imagem } : {}),
    });
  }

  async listarCatalogo(): Promise<ProdutoComVariantes[]> {
    return this.produtoRepository.findAll();
  }

  async atualizarEstoqueVariante(sku: string, novaQuantidade: number): Promise<VarianteProduto> {
    if (!sku.trim() || !Number.isInteger(novaQuantidade) || novaQuantidade < 0 || novaQuantidade > 100000) {
      throw new AppError('A quantidade em estoque deve ser um inteiro entre 0 e 100000.', 400);
    }

    const variante = await this.produtoRepository.findBySku(sku);
    if (!variante) {
      throw new AppError(`Variante com SKU '${sku}' não encontrada.`, 404);
    }

    return this.produtoRepository.updateEstoque(sku, novaQuantidade);
  }

  async adicionarVariante(produtoId: number, dados: NovaVarianteDTO): Promise<VarianteProduto> {
    if (
      !Number.isInteger(produtoId) ||
      produtoId <= 0 ||
      typeof dados.sku !== 'string' ||
      dados.sku.trim().length < 2 ||
      typeof dados.cor !== 'string' ||
      dados.cor.trim().length < 2 ||
      typeof dados.tamanho !== 'string' ||
      dados.tamanho.trim().length < 1 ||
      !Number.isInteger(dados.quantidadeEstoque) ||
      dados.quantidadeEstoque < 0 ||
      dados.quantidadeEstoque > 100000
    ) {
      throw new AppError('Dados da variante inválidos.', 400);
    }

    const produto = await this.produtoRepository.findById(produtoId);
    if (!produto) {
      throw new AppError('Produto não encontrado.', 404);
    }

    const sku = normalizarSku(dados.sku);
    const existente = await this.produtoRepository.findBySku(sku);
    if (existente) {
      throw new AppError(`Já existe uma variante cadastrada com o SKU '${sku}'.`, 409);
    }

    return this.produtoRepository.addVariante(produtoId, { ...dados, sku });
  }

  async removerProduto(id: number): Promise<void> {
    const produto = await this.produtoRepository.findById(id);
    if (!produto) {
      throw new AppError('Produto não encontrado.', 404);
    }

    await this.produtoRepository.delete(id);
  }

  buscarImagem(id: string): Promise<ImagemArmazenada | null> {
    return this.produtoRepository.findImagem(id);
  }
}
