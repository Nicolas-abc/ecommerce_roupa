import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { AppError } from '../errors/appError.js';
import { extensionsByMimeType } from '../middlewares/productImageUpload.js';
import type { CriarProdutoDTO, ImagemEnviada } from '../repositories/interfaces/IProdutoRepository.js';
import type { IProdutoService } from '../services/interfaces/IProdutoService.js';

function isValidImageSignature(mimeType: string, data: Buffer): boolean {
  if (mimeType === 'image/jpeg') {
    return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  return mimeType === 'image/webp' && data.toString('ascii', 0, 4) === 'RIFF' &&
    data.toString('ascii', 8, 12) === 'WEBP';
}

/** Valida a foto enviada pelo painel e monta o registro e a URL pública dela. */
function prepararImagemEnviada(req: Request): { imagem: ImagemEnviada; imagemUrl: string } | undefined {
  if (!req.file) return undefined;
  if (!isValidImageSignature(req.file.mimetype, req.file.buffer)) {
    throw new AppError('O conteúdo do arquivo não corresponde a uma imagem JPG, PNG ou WEBP.', 400);
  }
  const id = randomUUID();
  const publicApiUrl = (process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`)
    .replace(/\/+$/, '');
  return {
    imagem: { id, mimeType: req.file.mimetype, dados: req.file.buffer },
    imagemUrl: `${publicApiUrl}/uploads/${id}${extensionsByMimeType[req.file.mimetype]}`,
  };
}

const IMAGEM_SALVA = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(jpg|png|webp)$/;

export class ProdutoController {
  constructor(private readonly produtoService: IProdutoService) {}

  criar = async (req: Request, res: Response): Promise<Response> => {
    try {
      let dadosRecebidos = req.body ?? {};
      if (typeof dadosRecebidos.variantes === 'string') {
        try {
          dadosRecebidos = {
            ...dadosRecebidos,
            variantes: JSON.parse(dadosRecebidos.variantes),
          };
        } catch {
          throw new AppError('A lista de variantes está em formato inválido.', 400);
        }
      }

      const imagemEnviada = prepararImagemEnviada(req);
      const imagemUrl = imagemEnviada?.imagemUrl ?? dadosRecebidos.imagemUrl;
      const imagem = imagemEnviada?.imagem;

      const dadosProduto: CriarProdutoDTO = {
        nome: dadosRecebidos.nome,
        descricao: dadosRecebidos.descricao,
        precoBase: Number(dadosRecebidos.precoBase),
        categoria: dadosRecebidos.categoria,
        composicaoTextil: dadosRecebidos.composicaoTextil,
        imagemUrl,
        ...(imagem ? { imagem } : {}),
        variantes: dadosRecebidos.variantes,
      };
      const resultado = await this.produtoService.salvarProduto(dadosProduto);
      return res.status(201).json({
        mensagem: 'Produto cadastrado com sucesso no catálogo.',
        dados: resultado.produto,
        alertas: resultado.alertasEstoqueBaixo,
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ erro: error.message });
      }
      console.error('Erro inesperado ao criar produto:', error);
      return res.status(500).json({ erro: 'Erro interno do servidor.' });
    }
  };

  servirImagem = async (req: Request, res: Response): Promise<Response | void> => {
    try {
      const arquivo = req.params.arquivo;
      const encontrado = typeof arquivo === 'string' ? IMAGEM_SALVA.exec(arquivo) : null;
      const imagem = encontrado?.[1] ? await this.produtoService.buscarImagem(encontrado[1]) : null;
      if (!imagem) return res.status(404).json({ erro: 'Imagem não encontrada.' });
      res.set({
        'Content-Type': imagem.mimeType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      });
      return res.send(Buffer.from(imagem.dados));
    } catch (error) {
      console.error('Erro ao carregar imagem de produto:', error);
      return res.status(500).json({ erro: 'Erro interno ao carregar imagem.' });
    }
  };

  listar = async (_req: Request, res: Response): Promise<Response> => {
    try {
      const produtos = await this.produtoService.listarCatalogo();
      return res.status(200).json(produtos);
    } catch (error) {
      console.error('Erro ao listar catálogo:', error);
      return res.status(500).json({ erro: 'Erro interno ao buscar catálogo.' });
    }
  };

  atualizarEstoque = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { sku } = req.params;
      const { quantidadeEstoque } = req.body ?? {};

      if (typeof sku !== 'string' || !sku.trim()) {
        throw new AppError('SKU inválido.', 400);
      }
      if (typeof quantidadeEstoque !== 'number') {
        throw new AppError('A quantidade em estoque deve ser informada.', 400);
      }

      const varianteAtualizada = await this.produtoService.atualizarEstoqueVariante(
        sku,
        quantidadeEstoque
      );

      return res.status(200).json({
        mensagem: 'Estoque atualizado com sucesso.',
        variante: varianteAtualizada,
      });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ erro: error.message });
      }
      console.error('Erro ao atualizar estoque:', error);
      return res.status(500).json({ erro: 'Erro interno ao atualizar estoque.' });
    }
  };

  atualizar = async (req: Request, res: Response): Promise<Response> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('ID do produto inválido.', 400);
      }
      const dadosRecebidos = req.body ?? {};
      const imagemEnviada = prepararImagemEnviada(req);
      const produto = await this.produtoService.atualizarProduto(id, {
        nome: dadosRecebidos.nome,
        descricao: dadosRecebidos.descricao,
        precoBase: Number(dadosRecebidos.precoBase),
        categoria: dadosRecebidos.categoria,
        composicaoTextil: dadosRecebidos.composicaoTextil,
        ...(imagemEnviada ? { imagem: imagemEnviada.imagem, imagemUrl: imagemEnviada.imagemUrl } : {}),
      });
      return res.status(200).json({ mensagem: 'Produto atualizado.', dados: produto });
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ erro: error.message });
      }
      console.error('Erro ao atualizar produto:', error);
      return res.status(500).json({ erro: 'Erro interno ao atualizar produto.' });
    }
  };

  adicionarVariante = async (req: Request, res: Response): Promise<Response> => {
    try {
      const produtoId = Number(req.params.id);
      if (!Number.isInteger(produtoId) || produtoId <= 0) {
        throw new AppError('ID do produto inválido.', 400);
      }
      const variante = await this.produtoService.adicionarVariante(produtoId, req.body);
      return res.status(201).json(variante);
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ erro: error.message });
      }
      console.error('Erro ao adicionar variante:', error);
      return res.status(500).json({ erro: 'Erro interno ao adicionar variante.' });
    }
  };

  remover = async (req: Request, res: Response): Promise<Response> => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('ID do produto inválido.', 400);
      }
      await this.produtoService.removerProduto(id);
      return res.status(204).send();
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ erro: error.message });
      }
      console.error('Erro ao remover produto:', error);
      return res.status(500).json({ erro: 'Erro interno ao remover produto.' });
    }
  };
}