import { prisma } from '../lib/prisma.js';
import type { Produto, VarianteProduto } from '../generated/prisma/client.js';
import type {
  AtualizarProdutoDTO,
  CriarProdutoDTO,
  ImagemArmazenada,
  IProdutoRepository,
  NovaVarianteDTO,
  ProdutoComVariantes,
} from './interfaces/IProdutoRepository.js';

export class ProdutoRepositoryImpl implements IProdutoRepository {
  async findBySku(sku: string): Promise<VarianteProduto | null> {
    return prisma.varianteProduto.findUnique({
      where: { sku },
    });
  }

  async findById(id: number): Promise<ProdutoComVariantes | null> {
    return prisma.produto.findUnique({
      where: { id },
      include: { variantes: true },
    });
  }

  async save(dados: CriarProdutoDTO): Promise<ProdutoComVariantes> {
    const imagem = dados.imagem;
    return prisma.$transaction(async (tx) => {
      if (imagem) {
        await tx.imagemProduto.create({
          data: { id: imagem.id, mimeType: imagem.mimeType, dados: new Uint8Array(imagem.dados) },
        });
      }
      return tx.produto.create({
        data: {
          nome: dados.nome,
          descricao: dados.descricao ?? null,
          precoBase: dados.precoBase,
          categoria: dados.categoria,
          composicaoTextil: dados.composicaoTextil ?? null,
          imagemUrl: dados.imagemUrl ?? dados.variantes[0]?.imagemUrl ?? null,
          variantes: {
            create: dados.variantes.map((v) => ({
              sku: v.sku,
              cor: v.cor,
              tamanho: v.tamanho,
              quantidadeEstoque: v.quantidadeEstoque,
              imagemUrl: v.imagemUrl ?? null,
            })),
          },
        },
        include: { variantes: true },
      });
    });
  }

  async update(id: number, dados: AtualizarProdutoDTO): Promise<ProdutoComVariantes> {
    const imagem = dados.imagem;
    return prisma.$transaction(async (tx) => {
      if (imagem) {
        await tx.imagemProduto.create({
          data: { id: imagem.id, mimeType: imagem.mimeType, dados: new Uint8Array(imagem.dados) },
        });
      }
      return tx.produto.update({
        where: { id },
        data: {
          nome: dados.nome,
          descricao: dados.descricao ?? null,
          precoBase: dados.precoBase,
          categoria: dados.categoria,
          composicaoTextil: dados.composicaoTextil ?? null,
          ...(dados.imagemUrl ? { imagemUrl: dados.imagemUrl } : {}),
        },
        include: { variantes: true },
      });
    });
  }

  findImagem(id: string): Promise<ImagemArmazenada | null> {
    return prisma.imagemProduto.findUnique({
      where: { id },
      select: { mimeType: true, dados: true },
    });
  }

  async findAll(): Promise<ProdutoComVariantes[]> {
    return prisma.produto.findMany({
      where: { ativo: true },
      include: {
        variantes: true,
      },
      orderBy: { criadoEm: 'desc' },
    });
  }

  async addVariante(produtoId: number, dados: NovaVarianteDTO): Promise<VarianteProduto> {
    return prisma.varianteProduto.create({
      data: {
        sku: dados.sku,
        cor: dados.cor,
        tamanho: dados.tamanho,
        quantidadeEstoque: dados.quantidadeEstoque,
        imagemUrl: dados.imagemUrl ?? null,
        produtoId,
      },
    });
  }

  async updateEstoque(sku: string, novaQuantidade: number): Promise<VarianteProduto> {
    return prisma.varianteProduto.update({
      where: { sku },
      data: { quantidadeEstoque: novaQuantidade },
    });
  }

  async delete(id: number): Promise<void> {
    await prisma.produto.update({
      where: { id },
      data: { ativo: false },
    });
  }
}