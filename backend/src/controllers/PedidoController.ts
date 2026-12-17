import type { Request, Response } from 'express';
import { AppError } from '../errors/appError.js';
import type { IPedidoService } from '../services/interfaces/IPedidoService.js';
import { mascararCpf } from '../utils/cpf.js';
import { calcularFreteCentavos } from '../services/frete.js';

function getPrismaErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
}

function protegerCpf<T extends { clienteCpf: string }>(pedido: T): T {
  return { ...pedido, clienteCpf: mascararCpf(pedido.clienteCpf) };
}

export class PedidoController {
  constructor(private readonly pedidoService: IPedidoService) {}

  estimarFrete = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { estado, subtotalCentavos } = req.body ?? {};
      if (typeof estado !== 'string' || typeof subtotalCentavos !== 'number') {
        throw new AppError('Informe a UF e o subtotal para estimar o frete.', 400);
      }
      const freteCentavos = calcularFreteCentavos(estado, subtotalCentavos);
      return res.json({ freteCentavos, totalCentavos: subtotalCentavos + freteCentavos });
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      console.error('Erro ao estimar frete:', error);
      return res.status(500).json({ error: 'Não foi possível estimar o frete.' });
    }
  };

  acompanhar = async (req: Request, res: Response): Promise<Response> => {
    try {
      const pedido = await this.pedidoService.acompanhar(req.body);
      return res.json(pedido);
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error('Erro ao consultar acompanhamento do pedido:', error);
      return res.status(500).json({ error: 'Erro ao consultar o pedido.' });
    }
  };

  /** Sem `pagina` na URL devolve a lista inteira (formato antigo); com `pagina`, só a página pedida. */
  listar = async (req: Request, res: Response): Promise<Response> => {
    try {
      if (req.query.pagina === undefined) {
        const pedidos = await this.pedidoService.listar();
        return res.json(pedidos.map(protegerCpf));
      }
      const pagina = await this.pedidoService.listarPaginado(req.query);
      return res.json({ ...pagina, itens: pagina.itens.map(protegerCpf) });
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      console.error('Erro ao listar pedidos:', error);
      return res.status(500).json({ error: 'Erro ao listar pedidos.' });
    }
  };

  resumo = async (_req: Request, res: Response): Promise<Response> => {
    try {
      const resumo = await this.pedidoService.resumo();
      return res.json({ ...resumo, pendentes: resumo.pendentes.map(protegerCpf) });
    } catch (error) {
      console.error('Erro ao montar o resumo de vendas:', error);
      return res.status(500).json({ error: 'Erro ao carregar o resumo de vendas.' });
    }
  };

  criar = async (req: Request, res: Response): Promise<Response> => {
    try {
      const pedido = await this.pedidoService.criar(req.body);
      return res.status(201).json(protegerCpf(pedido));
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      if (getPrismaErrorCode(error) === 'P2034') {
        return res.status(409).json({ error: 'Estoque atualizado por outro pedido. Tente novamente.' });
      }
      console.error('Erro ao processar pedido:', error);
      return res.status(500).json({ error: 'Erro ao processar pedido.' });
    }
  };

  confirmarPagamentoSimulado = async (req: Request, res: Response): Promise<Response> => {
    try {
      const idInformado = req.params.id;
      const pedido = await this.pedidoService.confirmarPagamentoSimulado(
        typeof idInformado === 'string' ? idInformado : undefined,
        req.body
      );
      return res.json(protegerCpf(pedido));
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      if (getPrismaErrorCode(error) === 'P2034') {
        return res.status(409).json({ error: 'Estoque ou estado do pedido mudou. Tente novamente.' });
      }
      console.error('Erro ao confirmar pagamento simulado:', error);
      return res.status(500).json({ error: 'Erro ao confirmar pagamento.' });
    }
  };

  cancelarPedidoCliente = async (req: Request, res: Response): Promise<Response> => {
    try {
      const idInformado = req.params.id;
      const pedido = await this.pedidoService.cancelarPedidoCliente(
        typeof idInformado === 'string' ? idInformado : undefined,
        req.body
      );
      return res.json(protegerCpf(pedido));
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      console.error('Erro ao cancelar pedido do cliente:', error);
      return res.status(500).json({ error: 'Erro ao cancelar o pedido.' });
    }
  };

  cancelarPedidoAdmin = async (req: Request, res: Response): Promise<Response> => {
    try {
      const idInformado = req.params.id;
      const pedido = await this.pedidoService.cancelarPedidoAdmin(
        typeof idInformado === 'string' ? idInformado : undefined
      );
      return res.json(protegerCpf(pedido));
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      console.error('Erro ao cancelar pedido pelo painel:', error);
      return res.status(500).json({ error: 'Erro ao cancelar o pedido.' });
    }
  };

  marcarEntregue = async (req: Request, res: Response): Promise<Response> => {
    try {
      const idInformado = req.params.id;
      const pedido = await this.pedidoService.marcarEntregue(
        typeof idInformado === 'string' ? idInformado : undefined
      );
      return res.json(protegerCpf(pedido));
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error('Erro ao confirmar entrega:', error);
      return res.status(500).json({ error: 'Erro ao confirmar entrega.' });
    }
  };

  marcarEnviado = async (req: Request, res: Response): Promise<Response> => {
    try {
      const idInformado = req.params.id;
      const pedido = await this.pedidoService.marcarEnviado(
        typeof idInformado === 'string' ? idInformado : undefined,
        req.body?.codigoRastreio
      );
      return res.json(protegerCpf(pedido));
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      if (getPrismaErrorCode(error) === 'P2002') {
        return res.status(409).json({ error: 'Este código de rastreio já está associado a outro pedido. Informe um código diferente.' });
      }
      console.error('Erro ao registrar envio:', error);
      return res.status(500).json({ error: 'Não foi possível registrar o envio.' });
    }
  };

  confirmarRecebimentoCliente = async (req: Request, res: Response): Promise<Response> => {
    try {
      const idInformado = req.params.id;
      const pedido = await this.pedidoService.confirmarRecebimentoCliente(
        typeof idInformado === 'string' ? idInformado : undefined,
        req.body
      );
      return res.json(protegerCpf(pedido));
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      console.error('Erro ao confirmar recebimento do pedido:', error);
      return res.status(500).json({ error: 'Não foi possível confirmar o recebimento.' });
    }
  };

  solicitarTroca = async (req: Request, res: Response): Promise<Response> => {
    try {
      const solicitacao = await this.pedidoService.solicitarTroca(req.body);
      return res.status(201).json(solicitacao);
    } catch (error) {
      if (error instanceof AppError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      if (getPrismaErrorCode(error) === 'P2034') {
        return res.status(409).json({ error: 'Este pedido já possui uma solicitação ou não está mais elegível.' });
      }
      console.error('Erro ao registrar solicitação de troca:', error);
      return res.status(500).json({ error: 'Erro ao registrar solicitação de troca.' });
    }
  };

  marcarSolicitacaoRecebida = async (req: Request, res: Response): Promise<Response> => {
    try {
      const id = req.params.id;
      const solicitacao = await this.pedidoService.marcarSolicitacaoRecebida(typeof id === 'string' ? id : undefined);
      return res.json(solicitacao);
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      console.error('Erro ao registrar recebimento da devolução:', error);
      return res.status(500).json({ error: 'Não foi possível registrar o recebimento.' });
    }
  };

  concluirSolicitacao = async (req: Request, res: Response): Promise<Response> => {
    try {
      const id = req.params.id;
      const solicitacao = await this.pedidoService.concluirSolicitacao(typeof id === 'string' ? id : undefined);
      return res.json(solicitacao);
    } catch (error) {
      if (error instanceof AppError) return res.status(error.statusCode).json({ error: error.message });
      console.error('Erro ao concluir troca ou reembolso:', error);
      return res.status(500).json({ error: 'Não foi possível concluir a solicitação.' });
    }
  };
}
