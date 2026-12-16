import type { Produto, VarianteProduto } from '../../generated/prisma/client.js';

export type ProdutoComVariantes = Produto & {
  variantes: VarianteProduto[];
};

export interface NovaVarianteDTO {
  sku: string;
  cor: string;
  tamanho: string;
  quantidadeEstoque: number;
  imagemUrl?: string | null;
}

export interface CriarProdutoDTO {
  nome: string;
  descricao?: string | null;
  precoBase: number;
  categoria: string;
  composicaoTextil?: string | null;
  imagemUrl?: string | null;
  /** Arquivo enviado pelo painel, salvo junto com o produto. */
  imagem?: ImagemEnviada;
  variantes: NovaVarianteDTO[];
}

/** Campos editáveis de um produto já cadastrado (SKUs e estoque têm rotas próprias). */
export interface AtualizarProdutoDTO {
  nome: string;
  descricao?: string | null;
  precoBase: number;
  categoria: string;
  composicaoTextil?: string | null;
  /** Só muda quando o lojista envia uma foto nova. */
  imagemUrl?: string;
  imagem?: ImagemEnviada;
}

export interface ImagemEnviada {
  id: string;
  mimeType: string;
  dados: Buffer;
}

export interface ImagemArmazenada {
  mimeType: string;
  dados: Uint8Array;
}

export interface IProdutoRepository {
  findBySku(sku: string): Promise<VarianteProduto | null>;
  findById(id: number): Promise<ProdutoComVariantes | null>;
  save(dados: CriarProdutoDTO): Promise<ProdutoComVariantes>;
  update(id: number, dados: AtualizarProdutoDTO): Promise<ProdutoComVariantes>;
  findAll(): Promise<ProdutoComVariantes[]>;
  addVariante(produtoId: number, dados: NovaVarianteDTO): Promise<VarianteProduto>;
  updateEstoque(sku: string, novaQuantidade: number): Promise<VarianteProduto>;
  delete(id: number): Promise<void>;
  findImagem(id: string): Promise<ImagemArmazenada | null>;
}