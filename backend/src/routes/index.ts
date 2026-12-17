import { Router } from 'express';
import { ProdutoRepositoryImpl } from '../repositories/ProdutoRepositoryImpl.js';
import { ProdutoServiceImpl } from '../services/ProdutoServiceImpl.js';
import { ProdutoController } from '../controllers/ProdutoController.js';
import { PedidoController } from '../controllers/PedidoController.js';
import { AuthController } from '../controllers/AuthController.js';
import { PedidoRepositoryImpl } from '../repositories/PedidoRepositoryImpl.js';
import { PedidoServiceImpl } from '../services/PedidoServiceImpl.js';
import { adminAuth } from '../middlewares/adminAuth.js';
import { uploadProductImage } from '../middlewares/productImageUpload.js';
import { limitarAcoesPublicas, limitarConsultaPedidos, limitarCriacaoPedidos, limitarEstimativaFrete, limitarLoginAdmin } from '../middlewares/rateLimits.js';

const routes = Router();
const uploadsRoutes = Router();

// Composition Root
const produtoRepository = new ProdutoRepositoryImpl();
const produtoService = new ProdutoServiceImpl(produtoRepository);
const produtoController = new ProdutoController(produtoService);
const pedidoRepository = new PedidoRepositoryImpl();
const pedidoService = new PedidoServiceImpl(pedidoRepository);
const pedidoController = new PedidoController(pedidoService);
const authController = new AuthController();

// Autenticação do Painel Lojista
routes.post('/admin/login', limitarLoginAdmin, authController.login);
routes.post('/admin/logout', adminAuth, authController.logout);

// Endpoints Públicos da Vitrine e Pós-Venda
routes.get('/produtos', produtoController.listar);
routes.post('/frete/estimativa', limitarEstimativaFrete, pedidoController.estimarFrete);
routes.post('/pedidos', limitarCriacaoPedidos, pedidoController.criar);
routes.post('/pedidos/:id/pagamento-simulado', limitarAcoesPublicas, pedidoController.confirmarPagamentoSimulado);
routes.post('/pedidos/:id/cancelar', limitarAcoesPublicas, pedidoController.cancelarPedidoCliente);
routes.post('/pedidos/:id/confirmar-recebimento', limitarAcoesPublicas, pedidoController.confirmarRecebimentoCliente);
routes.post('/pedidos/consultar', limitarConsultaPedidos, pedidoController.acompanhar);
routes.post('/trocas', limitarAcoesPublicas, pedidoController.solicitarTroca);
routes.patch('/trocas/:id/recebida', adminAuth, pedidoController.marcarSolicitacaoRecebida);
routes.patch('/trocas/:id/concluir', adminAuth, pedidoController.concluirSolicitacao);

// Endpoints Protegidos (Exigem x-admin-token)
routes.get('/pedidos', adminAuth, pedidoController.listar);
routes.get('/pedidos/resumo', adminAuth, pedidoController.resumo);
routes.post('/produtos', adminAuth, uploadProductImage.single('imagem'), produtoController.criar);
routes.patch('/produtos/:id', adminAuth, uploadProductImage.single('imagem'), produtoController.atualizar);
routes.post('/produtos/:id/variantes', adminAuth, produtoController.adicionarVariante);
routes.patch('/produtos/variantes/:sku/estoque', adminAuth, produtoController.atualizarEstoque);
routes.delete('/produtos/:id', adminAuth, produtoController.remover);
routes.patch('/pedidos/:id/entregar', adminAuth, pedidoController.marcarEntregue);
routes.patch('/pedidos/:id/enviar', adminAuth, pedidoController.marcarEnviado);
routes.post('/pedidos/:id/cancelar-admin', adminAuth, pedidoController.cancelarPedidoAdmin);

// Imagens de produto salvas no banco (as antigas, em disco, são servidas antes pelo express.static)
uploadsRoutes.get('/:arquivo', produtoController.servirImagem);

export { routes, uploadsRoutes };

export function expirarPedidosPendentes(): Promise<number> {
  return pedidoService.expirarPedidosPendentes();
}
