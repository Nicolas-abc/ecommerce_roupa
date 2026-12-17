import { prisma } from '../lib/prisma.js';
import { AppError } from '../errors/appError.js';
import { calcularFreteCentavos } from '../services/frete.js';
import { trocaTemMesmoValor } from '../utils/regrasTroca.js';
import { STATUS_SOLICITACAO_PENDENTE, type FiltroPedidos } from '../utils/filtroPedidos.js';
import type { Prisma } from '../generated/prisma/client.js';
import { randomInt } from 'node:crypto';
import type {
  CriarPedidoDTO,
  IPedidoRepository,
  NovaSolicitacaoTrocaDTO,
  PedidoComDetalhes,
  ResumoPedidos,
  SolicitacaoConcluida,
  ResultadoEntrega,
} from './interfaces/IPedidoRepository.js';

const MAIOR_ID = 2_147_483_647;

/** Converte os filtros do painel no `where` do Prisma (busca por nº, nome ou e-mail). */
function montarFiltroPedidos(filtro: FiltroPedidos): Prisma.PedidoWhereInput {
  const condicoes: Prisma.PedidoWhereInput[] = [];
  if (filtro.status) condicoes.push({ status: filtro.status });
  if (filtro.desde || filtro.ate) {
    condicoes.push({
      criadoEm: {
        ...(filtro.desde ? { gte: filtro.desde } : {}),
        ...(filtro.ate ? { lt: filtro.ate } : {}),
      },
    });
  }
  if (filtro.busca) {
    const termo = filtro.busca.replace(/^#/, '');
    const ou: Prisma.PedidoWhereInput[] = [
      { clienteNome: { contains: termo, mode: 'insensitive' } },
      { clienteEmail: { contains: termo, mode: 'insensitive' } },
    ];
    if (/^\d+$/.test(termo) && Number(termo) <= MAIOR_ID) ou.unshift({ id: Number(termo) });
    condicoes.push({ OR: ou });
  }
  return condicoes.length ? { AND: condicoes } : {};
}

export class PedidoRepositoryImpl implements IPedidoRepository {
  listar(): Promise<PedidoComDetalhes[]> {
    return prisma.pedido.findMany({
      include: { itens: true, solicitacoesTroca: true },
      orderBy: { criadoEm: 'desc' },
    });
  }

  async listarPaginado(filtro: FiltroPedidos): Promise<{ itens: PedidoComDetalhes[]; total: number }> {
    const where = montarFiltroPedidos(filtro);
    const [total, itens] = await prisma.$transaction([
      prisma.pedido.count({ where }),
      prisma.pedido.findMany({
        where,
        include: { itens: true, solicitacoesTroca: true },
        orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
        skip: (filtro.pagina - 1) * filtro.porPagina,
        take: filtro.porPagina,
      }),
    ]);
    return { itens, total };
  }

  async resumo(): Promise<ResumoPedidos> {
    const [totalPedidos, soma, pendentes] = await prisma.$transaction([
      prisma.pedido.count(),
      prisma.pedido.aggregate({
        where: { status: { notIn: ['PENDENTE_PAGAMENTO', 'CANCELADO'] } },
        _sum: { valorTotal: true },
      }),
      prisma.pedido.findMany({
        where: { solicitacoesTroca: { some: { status: { in: STATUS_SOLICITACAO_PENDENTE } } } },
        include: { itens: true, solicitacoesTroca: true },
        orderBy: { criadoEm: 'desc' },
      }),
    ]);
    return {
      totalPedidos,
      faturamento: (soma._sum.valorTotal ?? 0).toString(),
      pendentes,
    };
  }

  buscarPorId(id: number) {
    return prisma.pedido.findUnique({ where: { id } });
  }

  buscarParaAcompanhamento(id: number): Promise<PedidoComDetalhes | null> {
    return prisma.pedido.findUnique({
      where: { id },
      include: { itens: true, solicitacoesTroca: true },
    });
  }

  async criar(dados: CriarPedidoDTO): Promise<PedidoComDetalhes> {
    return prisma.$transaction(async (tx) => {
      const agora = new Date();
      const pendenteAtivo = await tx.pedido.findFirst({
        where: {
          clienteEmail: dados.clienteEmail,
          status: 'PENDENTE_PAGAMENTO',
          OR: [{ expiraEm: null }, { expiraEm: { gt: agora } }],
        },
        select: { id: true },
      });
      if (pendenteAtivo) {
        throw new AppError(
          'Já existe um pedido aguardando pagamento para este e-mail. Use “Acompanhar pedido” para continuar ou cancelá-lo.',
          409
        );
      }

      let subtotalCentavos = 0;
      const itensPreparados = [];

      for (const item of dados.itens) {
        const variante = await tx.varianteProduto.findUnique({
          where: { sku: item.varianteSku },
          include: { produto: true },
        });

        if (!variante) {
          throw new AppError(`SKU '${item.varianteSku}' não encontrado.`, 404);
        }
        if (!variante.produto.ativo) {
          throw new AppError(`O produto ${variante.produto.nome} não está disponível.`, 409);
        }
        if (variante.quantidadeEstoque < item.quantidade) {
          throw new AppError(
            `Estoque insuficiente para ${variante.produto.nome} (${variante.cor}/${variante.tamanho}). Disponível: ${variante.quantidadeEstoque} un.`,
            409
          );
        }

        const estoqueReservado = await tx.varianteProduto.updateMany({
          where: { sku: item.varianteSku, quantidadeEstoque: { gte: item.quantidade } },
          data: { quantidadeEstoque: { decrement: item.quantidade } },
        });
        if (estoqueReservado.count !== 1) {
          throw new AppError(`Estoque insuficiente para ${variante.produto.nome}.`, 409);
        }

        const precoUnitarioCentavos = Math.round(Number(variante.produto.precoBase) * 100);
        if (!Number.isSafeInteger(precoUnitarioCentavos) || precoUnitarioCentavos <= 0) {
          throw new AppError(`Preço inválido para ${variante.produto.nome}.`, 500);
        }
        subtotalCentavos += precoUnitarioCentavos * item.quantidade;
        if (!Number.isSafeInteger(subtotalCentavos) || subtotalCentavos > 9_999_999_999) {
          throw new AppError('O valor total do pedido excede o limite permitido.', 400);
        }

        itensPreparados.push({
          varianteSku: variante.sku,
          nomeProduto: variante.produto.nome,
          cor: variante.cor,
          tamanho: variante.tamanho,
          quantidade: item.quantidade,
          precoUnitario: (precoUnitarioCentavos / 100).toFixed(2),
        });

      }

      const freteCentavos = calcularFreteCentavos(dados.enderecoEntrega.estado, subtotalCentavos);
      const valorTotalCentavos = subtotalCentavos + freteCentavos;
      if (valorTotalCentavos > 9_999_999_999) {
        throw new AppError('O valor total do pedido excede o limite permitido.', 400);
      }

      return tx.pedido.create({
        data: {
          clienteNome: dados.clienteNome,
          clienteEmail: dados.clienteEmail,
          clienteCpf: dados.clienteCpf,
          metodoPagamento: dados.metodoPagamento,
          enderecoCep: dados.enderecoEntrega.cep,
          enderecoLogradouro: dados.enderecoEntrega.logradouro,
          enderecoNumero: dados.enderecoEntrega.numero,
          enderecoComplemento: dados.enderecoEntrega.complemento || null,
          enderecoBairro: dados.enderecoEntrega.bairro,
          enderecoCidade: dados.enderecoEntrega.cidade,
          enderecoEstado: dados.enderecoEntrega.estado,
          status: 'PENDENTE_PAGAMENTO',
          expiraEm: new Date(Date.now() + 30 * 60 * 1000),
          estoqueBaixado: true,
          valorFrete: (freteCentavos / 100).toFixed(2),
          valorTotal: (valorTotalCentavos / 100).toFixed(2),
          itens: { create: itensPreparados },
        },
        include: { itens: true, solicitacoesTroca: true },
      });
    }, { isolationLevel: 'Serializable' });
  }

  async confirmarPagamentoSimulado(id: number): Promise<PedidoComDetalhes> {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({
        where: { id },
        include: { itens: true },
      });
      if (!pedido) {
        throw new AppError('Pedido não encontrado.', 404);
      }
      if (pedido.status !== 'PENDENTE_PAGAMENTO') {
        throw new AppError('Este pedido não está aguardando pagamento.', 409);
      }

      for (const item of pedido.itens) {
        const variante = await tx.varianteProduto.findUnique({
          where: { sku: item.varianteSku },
          include: { produto: true },
        });
        if (!variante || !variante.produto.ativo) {
          throw new AppError(
            `O produto ${item.nomeProduto} não está mais disponível. O pedido continua pendente.`,
            409
          );
        }

        if (!pedido.estoqueBaixado) {
          const estoqueBaixado = await tx.varianteProduto.updateMany({
            where: { sku: item.varianteSku, quantidadeEstoque: { gte: item.quantidade } },
            data: { quantidadeEstoque: { decrement: item.quantidade } },
          });
          if (estoqueBaixado.count !== 1) {
            throw new AppError(`Estoque insuficiente para ${item.nomeProduto}.`, 409);
          }
        }

      }

      const pagamentoAtualizado = await tx.pedido.updateMany({
        where: { id, status: 'PENDENTE_PAGAMENTO' },
        data: { status: 'PAGO', pagoEm: new Date(), expiraEm: null, estoqueBaixado: true },
      });
      if (pagamentoAtualizado.count !== 1) {
        throw new AppError('Este pedido não está mais aguardando pagamento.', 409);
      }

      const pedidoPago = await tx.pedido.findUnique({
        where: { id },
        include: { itens: true, solicitacoesTroca: true },
      });
      if (!pedidoPago) {
        throw new AppError('Não foi possível confirmar o pedido.', 500);
      }
      return pedidoPago;
    }, { isolationLevel: 'Serializable' });
  }

  async cancelarPedido(id: number, somentePendente = false): Promise<PedidoComDetalhes> {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({ where: { id }, include: { itens: true } });
      if (!pedido) throw new AppError('Pedido não encontrado.', 404);
      if (pedido.status !== 'PENDENTE_PAGAMENTO' && (somentePendente || pedido.status !== 'PAGO')) {
        throw new AppError('O pedido só pode ser cancelado antes do envio.', 409);
      }

      if (pedido.estoqueBaixado) {
        for (const item of pedido.itens) {
          const devolucao = await tx.varianteProduto.updateMany({
            where: { sku: item.varianteSku },
            data: { quantidadeEstoque: { increment: item.quantidade } },
          });
          if (devolucao.count !== 1) {
            throw new AppError(`Não foi possível devolver ao estoque o item ${item.nomeProduto}.`, 409);
          }
        }
      }

      const agora = new Date();
      const cancelamento = await tx.pedido.updateMany({
        where: { id, status: pedido.status },
        data: {
          status: 'CANCELADO',
          canceladoEm: agora,
          expiraEm: null,
          estoqueBaixado: false,
          ...(pedido.status === 'PAGO' ? { estornadoEm: agora, valorEstornado: pedido.valorTotal } : {}),
        },
      });
      if (cancelamento.count !== 1) throw new AppError('O estado do pedido mudou. Atualize a página e tente novamente.', 409);

      const pedidoCancelado = await tx.pedido.findUnique({
        where: { id },
        include: { itens: true, solicitacoesTroca: true },
      });
      if (!pedidoCancelado) throw new AppError('Pedido não encontrado.', 404);
      return pedidoCancelado;
    }, { isolationLevel: 'Serializable' });
  }

  async expirarPedidosPendentes(agora = new Date()): Promise<PedidoComDetalhes[]> {
    const expirados = await prisma.pedido.findMany({
      where: { status: 'PENDENTE_PAGAMENTO', expiraEm: { lte: agora } },
      select: { id: true },
    });
    const pedidosCancelados: PedidoComDetalhes[] = [];
    for (const pedido of expirados) {
      try {
        pedidosCancelados.push(await this.cancelarPedido(pedido.id, true));
      } catch (erro) {
        if (!(erro instanceof AppError) || erro.statusCode !== 409) throw erro;
      }
    }
    return pedidosCancelados;
  }

  async marcarEntregue(id: number): Promise<ResultadoEntrega> {
    const atualizacao = await prisma.pedido.updateMany({
      where: { id, status: 'ENVIADO', entregueEm: null },
      data: { status: 'ENTREGUE', entregueEm: new Date() },
    });

    if (atualizacao.count === 0) {
      const pedido = await prisma.pedido.findUnique({
        where: { id },
        select: { id: true, entregueEm: true },
      });
      if (!pedido) return { tipo: 'nao_encontrado' };
      if (pedido.entregueEm) return { tipo: 'ja_entregue' };
      return { tipo: 'estado_invalido' };
    }

    const pedido = await prisma.pedido.findUnique({
      where: { id },
      include: { itens: true, solicitacoesTroca: true },
    });
    return pedido ? { tipo: 'entregue', pedido } : { tipo: 'nao_encontrado' };
  }

  async marcarEnviado(id: number, codigoRastreio: string): Promise<PedidoComDetalhes> {
    const atualizacao = await prisma.pedido.updateMany({
      where: { id, status: 'PAGO', enviadoEm: null },
      data: { status: 'ENVIADO', enviadoEm: new Date(), codigoRastreio },
    });
    if (atualizacao.count !== 1) {
      const pedido = await prisma.pedido.findUnique({
        where: { id },
        select: { id: true, status: true, enviadoEm: true },
      });
      if (!pedido) throw new AppError('Pedido não encontrado.', 404);
      if (pedido.enviadoEm || pedido.status === 'ENVIADO' || pedido.status === 'ENTREGUE') {
        throw new AppError('Este pedido já foi enviado. O código de rastreio já está registrado.', 409);
      }
      throw new AppError('Só é possível registrar o envio de um pedido pago e ainda não enviado.', 409);
    }
    const pedidoEnviado = await prisma.pedido.findUnique({
      where: { id },
      include: { itens: true, solicitacoesTroca: true },
    });
    if (!pedidoEnviado) throw new AppError('Pedido não encontrado.', 404);
    return pedidoEnviado;
  }

  async confirmarRecebimento(id: number): Promise<PedidoComDetalhes> {
    const atualizacao = await prisma.pedido.updateMany({
      where: { id, status: 'ENTREGUE', entregueEm: { not: null }, recebimentoConfirmadoEm: null },
      data: { recebimentoConfirmadoEm: new Date() },
    });
    const pedido = await prisma.pedido.findUnique({
      where: { id },
      include: { itens: true, solicitacoesTroca: true },
    });
    if (!pedido) throw new AppError('Pedido não encontrado.', 404);
    if (atualizacao.count === 1 || pedido.recebimentoConfirmadoEm) return pedido;
    if (pedido.status !== 'ENTREGUE' || !pedido.entregueEm) {
      throw new AppError('Você só pode confirmar o recebimento depois que o pedido for marcado como entregue.', 409);
    }
    throw new AppError('Não foi possível registrar a confirmação de recebimento.', 409);
  }

  async criarSolicitacaoTroca(
    dados: NovaSolicitacaoTrocaDTO
  ) {
    const alteracao = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({
        where: { id: dados.pedidoId },
        include: { itens: true },
      });
      if (!pedido || pedido.status !== 'ENTREGUE' || pedido.entregueEm?.getTime() !== dados.entregueEm.getTime()) {
        return null;
      }

      let varianteDesejadaSku: string | undefined;
      if (dados.itemPedidoId) {
        const item = pedido.itens.find((pedidoItem) => pedidoItem.id === dados.itemPedidoId);
        if (!item) throw new AppError('O item selecionado não pertence a este pedido.', 400);
        if (!Number.isInteger(dados.quantidade) || Number(dados.quantidade) <= 0 || Number(dados.quantidade) > item.quantidade) {
          throw new AppError('A quantidade precisa estar entre 1 e a quantidade comprada.', 400);
        }

        if (dados.acaoDesejada === 'TROCA_TAMANHO') {
          const varianteOriginal = await tx.varianteProduto.findUnique({
            where: { sku: item.varianteSku },
            include: { produto: true },
          });
          if (!varianteOriginal || !varianteOriginal.produto.ativo) {
            throw new AppError('O produto original não está disponível para troca.', 409);
          }
          const skuDesejado = dados.varianteDesejadaSku;
          if (!skuDesejado) throw new AppError('Selecione a variante desejada.', 400);
          const varianteAlvo = await tx.varianteProduto.findUnique({
            where: { sku: skuDesejado },
            include: { produto: true },
          });
          if (!varianteAlvo || !varianteAlvo.produto.ativo) {
            throw new AppError('Não encontramos esse produto, cor e tamanho para troca.', 409);
          }
          // Vale a mesma peça (outra unidade, ex.: defeito), outra cor/tamanho do mesmo produto
          // ou qualquer outro produto com o mesmo valor pago pelo item devolvido.
          const mesmoProduto = varianteAlvo.produtoId === varianteOriginal.produtoId;
          if (!mesmoProduto && !trocaTemMesmoValor(item.precoUnitario, varianteAlvo.produto.precoBase)) {
            throw new AppError('A troca só pode ser feita por um produto de mesmo valor do item devolvido.', 409);
          }
          varianteDesejadaSku = varianteAlvo.sku;
        }
      } else if (dados.acaoDesejada !== 'ARREPENDIMENTO_REEMBOLSO') {
        throw new AppError('Selecione um item para a troca ou vale.', 400);
      }

      const resultado = await tx.pedido.updateMany({
        where: {
          id: dados.pedidoId,
          status: 'ENTREGUE',
          entregueEm: dados.entregueEm,
        },
        data: { status: dados.acaoDesejada === 'ARREPENDIMENTO_REEMBOLSO' ? 'DEVOLUCAO_SOLICITADA' : 'TROCA_SOLICITADA' },
      });

      if (resultado.count !== 1) return null;

      return tx.solicitacaoTroca.create({
        data: {
          pedidoId: dados.pedidoId,
          motivo: dados.motivo,
          acaoDesejada: dados.acaoDesejada,
          codigoPostagem: dados.codigoPostagem,
          quantidade: dados.quantidade ?? 1,
          ...(dados.itemPedidoId ? { itemPedidoId: dados.itemPedidoId } : {}),
          ...(varianteDesejadaSku ? { varianteDesejadaSku } : {}),
        },
      });
    }, { isolationLevel: 'Serializable' });

    return alteracao;
  }

  async marcarSolicitacaoRecebida(id: number) {
    return prisma.$transaction(async (tx) => {
      const solicitacao = await tx.solicitacaoTroca.findUnique({ where: { id } });
      if (!solicitacao) throw new AppError('Solicitação não encontrada.', 404);
      if (solicitacao.status !== 'SOLICITADA') throw new AppError('Esta solicitação não aguarda recebimento.', 409);
      const atualizacao = await tx.solicitacaoTroca.updateMany({
        where: { id, status: 'SOLICITADA' },
        data: { status: 'RECEBIDA', recebidoEm: new Date() },
      });
      if (atualizacao.count !== 1) throw new AppError('O estado da solicitação mudou. Atualize e tente novamente.', 409);
      return (await tx.solicitacaoTroca.findUnique({ where: { id } }))!;
    }, { isolationLevel: 'Serializable' });
  }

  async concluirSolicitacao(id: number): Promise<SolicitacaoConcluida> {
    return prisma.$transaction(async (tx) => {
      const solicitacao = await tx.solicitacaoTroca.findUnique({
        where: { id },
        include: { pedido: { include: { itens: true } }, itemPedido: true },
      });
      if (!solicitacao) throw new AppError('Solicitação não encontrada.', 404);
      if (solicitacao.status !== 'RECEBIDA') throw new AppError('Marque o recebimento antes de concluir a solicitação.', 409);

      const agora = new Date();
      let valorReembolsado: string | undefined;
      let valorVale: string | undefined;
      let codigoVale: string | undefined;
      let pecaEnviada: string | undefined;
      const pecaDevolvida = solicitacao.itemPedido
        ? `${solicitacao.itemPedido.nomeProduto} · ${solicitacao.itemPedido.cor}/${solicitacao.itemPedido.tamanho}`
        : undefined;

      if (solicitacao.acaoDesejada === 'ARREPENDIMENTO_REEMBOLSO') {
        if (solicitacao.pedido.estoqueBaixado) {
          for (const item of solicitacao.pedido.itens) {
            const devolucao = await tx.varianteProduto.updateMany({
              where: { sku: item.varianteSku },
              data: { quantidadeEstoque: { increment: item.quantidade } },
            });
            if (devolucao.count !== 1) throw new AppError(`Não foi possível devolver ${item.nomeProduto} ao estoque.`, 409);
          }
        }
        valorReembolsado = Number(solicitacao.pedido.valorTotal).toFixed(2);
        const pedidoAtualizado = await tx.pedido.updateMany({
          where: { id: solicitacao.pedidoId, status: 'DEVOLUCAO_SOLICITADA' },
          data: {
            status: 'REEMBOLSADO',
            estornadoEm: agora,
            valorEstornado: valorReembolsado,
            estoqueBaixado: false,
          },
        });
        if (pedidoAtualizado.count !== 1) throw new AppError('O pedido não está aguardando a conclusão do reembolso.', 409);
      } else {
        if (!solicitacao.itemPedido) throw new AppError('O item devolvido não foi encontrado.', 409);
        const estoqueOriginal = await tx.varianteProduto.updateMany({
          where: { sku: solicitacao.itemPedido.varianteSku },
          data: { quantidadeEstoque: { increment: solicitacao.quantidade } },
        });
        if (estoqueOriginal.count !== 1) throw new AppError('Não foi possível devolver o item ao estoque.', 409);

        if (solicitacao.acaoDesejada === 'TROCA_TAMANHO') {
          if (!solicitacao.varianteDesejadaSku) throw new AppError('A variante de troca não foi registrada.', 409);
          const estoqueDesejado = await tx.varianteProduto.updateMany({
            where: {
              sku: solicitacao.varianteDesejadaSku,
              quantidadeEstoque: { gte: solicitacao.quantidade },
            },
            data: { quantidadeEstoque: { decrement: solicitacao.quantidade } },
          });
          if (estoqueDesejado.count !== 1) throw new AppError('A variante desejada ficou sem estoque. A operação não foi concluída e o estoque não foi alterado.', 409);
          const varianteEnviada = await tx.varianteProduto.findUnique({
            where: { sku: solicitacao.varianteDesejadaSku },
            include: { produto: { select: { nome: true } } },
          });
          if (varianteEnviada) {
            pecaEnviada = `${varianteEnviada.produto.nome} · ${varianteEnviada.cor}/${varianteEnviada.tamanho}`;
          }
          const pedidoAtualizado = await tx.pedido.updateMany({
            where: { id: solicitacao.pedidoId, status: 'TROCA_SOLICITADA' },
            data: { status: 'TROCA_CONCLUIDA' },
          });
          if (pedidoAtualizado.count !== 1) throw new AppError('O pedido não está aguardando a conclusão da troca.', 409);
        } else {
          valorVale = (Math.round(Number(solicitacao.itemPedido.precoUnitario) * 100 * solicitacao.quantidade) / 100).toFixed(2);
          codigoVale = `VALE-${randomInt(100000, 1000000)}-BR`;
          const pedidoAtualizado = await tx.pedido.updateMany({
            where: { id: solicitacao.pedidoId, status: 'TROCA_SOLICITADA' },
            data: { status: 'VALE_EMITIDO' },
          });
          if (pedidoAtualizado.count !== 1) throw new AppError('O pedido não está aguardando a conclusão do vale.', 409);
        }
      }

      const atualizacao = await tx.solicitacaoTroca.updateMany({
        where: { id, status: 'RECEBIDA' },
        data: {
          status: 'CONCLUIDA',
          concluidaEm: agora,
          ...(valorReembolsado ? { valorReembolsado } : {}),
          ...(valorVale ? { valorVale } : {}),
          ...(codigoVale ? { codigoVale } : {}),
        },
      });
      if (atualizacao.count !== 1) throw new AppError('O estado da solicitação mudou. Atualize e tente novamente.', 409);
      const concluida = (await tx.solicitacaoTroca.findUnique({ where: { id } }))!;
      return {
        ...concluida,
        ...(pecaDevolvida ? { pecaDevolvida } : {}),
        ...(pecaEnviada ? { pecaEnviada } : {}),
      };
    }, { isolationLevel: 'Serializable' });
  }
}

