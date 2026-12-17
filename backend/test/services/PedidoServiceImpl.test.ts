import assert from 'node:assert/strict';
import test from 'node:test';
import type {
  CriarPedidoDTO,
  IPedidoRepository,
  NovaSolicitacaoTrocaDTO,
  PedidoComDetalhes,
  ResultadoEntrega,
} from '../../src/repositories/interfaces/IPedidoRepository.js';
import type { SolicitacaoTroca } from '../../src/generated/prisma/client.js';
import { PedidoServiceImpl } from '../../src/services/PedidoServiceImpl.js';

function criarRepositorioDeTeste(pedidoAcompanhamento: PedidoComDetalhes | null = null) {
  const pedidosCriados: CriarPedidoDTO[] = [];
  const consultasAcompanhamento: number[] = [];
  const pagamentosConfirmados: number[] = [];
  const pedidosCancelados: number[] = [];
  const solicitacoesCriadas: NovaSolicitacaoTrocaDTO[] = [];
  const paginasConsultadas: number[] = [];
  const cenarioPaginacao = { total: 0 };
  const repositorio: IPedidoRepository = {
    async listar() {
      return [];
    },
    async listarPaginado(filtro) {
      paginasConsultadas.push(filtro.pagina);
      return { itens: [], total: cenarioPaginacao.total };
    },
    async resumo() {
      return { totalPedidos: 0, faturamento: '0', pendentes: [] };
    },
    async buscarPorId() {
      return pedidoAcompanhamento;
    },
    async buscarParaAcompanhamento(id) {
      consultasAcompanhamento.push(id);
      return pedidoAcompanhamento;
    },
    async criar(dados) {
      pedidosCriados.push(dados);
      return { clienteCpf: dados.clienteCpf } as PedidoComDetalhes;
    },
    async confirmarPagamentoSimulado(id) {
      pagamentosConfirmados.push(id);
      if (!pedidoAcompanhamento) {
        throw new Error('Pedido de teste não foi configurado.');
      }
      return {
        ...pedidoAcompanhamento,
        status: 'PAGO',
        pagoEm: new Date('2026-12-10T12:01:00.000Z'),
      };
    },
    async cancelarPedido(id) {
      pedidosCancelados.push(id);
      if (!pedidoAcompanhamento) throw new Error('Pedido de teste não foi configurado.');
      return { ...pedidoAcompanhamento, status: 'CANCELADO', canceladoEm: new Date() };
    },
    async marcarEnviado() {
      if (!pedidoAcompanhamento) throw new Error('Pedido de teste não foi configurado.');
      return {
        ...pedidoAcompanhamento,
        status: 'ENVIADO',
        enviadoEm: new Date('2026-12-11T10:00:00.000Z'),
        codigoRastreio: 'BR123456789',
      };
    },
    async confirmarRecebimento() {
      if (!pedidoAcompanhamento) throw new Error('Pedido de teste não foi configurado.');
      return {
        ...pedidoAcompanhamento,
        status: 'ENTREGUE',
        entregueEm: new Date('2026-12-12T10:00:00.000Z'),
        recebimentoConfirmadoEm: new Date('2026-12-13T10:00:00.000Z'),
      };
    },
    async expirarPedidosPendentes() { return []; },
    async marcarSolicitacaoRecebida() { throw new Error('Solicitação de teste não foi configurada.'); },
    async concluirSolicitacao() { throw new Error('Solicitação de teste não foi configurada.'); },
    async marcarEntregue(): Promise<ResultadoEntrega> {
      return { tipo: 'nao_encontrado' };
    },
    async criarSolicitacaoTroca(_dados: NovaSolicitacaoTrocaDTO) {
      solicitacoesCriadas.push(_dados);
      return {
        id: 101,
        pedidoId: _dados.pedidoId,
        motivo: _dados.motivo,
        acaoDesejada: _dados.acaoDesejada,
        codigoPostagem: _dados.codigoPostagem,
        itemPedidoId: _dados.itemPedidoId ?? null,
        quantidade: _dados.quantidade ?? 1,
        varianteDesejadaSku: _dados.varianteDesejadaSku ?? null,
        status: 'SOLICITADA',
        recebidoEm: null,
        concluidaEm: null,
        valorReembolsado: null,
        valorVale: null,
        codigoVale: null,
        criadoEm: new Date(),
      } as SolicitacaoTroca;
    },
  };

  return { repositorio, pedidosCriados, consultasAcompanhamento, pagamentosConfirmados, pedidosCancelados, solicitacoesCriadas, paginasConsultadas, cenarioPaginacao };
}

function criarPedidoAcompanhamento(): PedidoComDetalhes {
  return {
    id: 42,
    clienteNome: 'Ana Silva',
    clienteEmail: 'ana@example.com',
    clienteCpf: '***.***.***-4725',
    metodoPagamento: 'PIX',
    status: 'PAGO',
    valorTotal: '124.90' as unknown as PedidoComDetalhes['valorTotal'],
    valorFrete: '24.90' as unknown as PedidoComDetalhes['valorFrete'],
    enderecoCep: '12345678',
    enderecoLogradouro: 'Rua das Flores',
    enderecoNumero: '10',
    enderecoComplemento: null,
    enderecoBairro: 'Centro',
    enderecoCidade: 'Maceió',
    enderecoEstado: 'AL',
    criadoEm: new Date('2026-12-10T12:00:00.000Z'),
    pagoEm: new Date('2026-12-10T12:01:00.000Z'),
    canceladoEm: null,
    expiraEm: null,
    enviadoEm: null,
    codigoRastreio: null,
    estornadoEm: null,
    valorEstornado: null,
    estoqueBaixado: true,
    entregueEm: null,
    recebimentoConfirmadoEm: null,
    itens: [
      {
        id: 1,
        pedidoId: 42,
        varianteSku: 'CAM-M',
        nomeProduto: 'Camisa',
        cor: 'Azul',
        tamanho: 'M',
        quantidade: 1,
        precoUnitario: '100.00' as unknown as PedidoComDetalhes['itens'][number]['precoUnitario'],
      },
    ],
    solicitacoesTroca: [],
  } as PedidoComDetalhes;
}

test('retorna somente os dados necessários quando pedido e e-mail correspondem', async () => {
  const pedido = criarPedidoAcompanhamento();
  const { repositorio, consultasAcompanhamento } = criarRepositorioDeTeste(pedido);
  const service = new PedidoServiceImpl(repositorio);

  const resultado = await service.acompanhar({
    pedidoId: '42',
    clienteEmail: ' Ana@Example.com ',
  });

  assert.deepEqual(resultado, {
    id: 42,
    status: 'PAGO',
    valorTotal: 124.9,
    valorFrete: 24.9,
    enderecoEntrega: {
      cep: '12345678', logradouro: 'Rua das Flores', numero: '10', complemento: null,
      bairro: 'Centro', cidade: 'Maceió', estado: 'AL',
    },
    criadoEm: pedido.criadoEm,
    pagoEm: pedido.pagoEm,
    canceladoEm: pedido.canceladoEm,
    expiraEm: pedido.expiraEm,
    enviadoEm: pedido.enviadoEm,
    codigoRastreio: pedido.codigoRastreio,
    estornadoEm: pedido.estornadoEm,
    valorEstornado: pedido.valorEstornado,
    entregueEm: null,
    recebimentoConfirmadoEm: null,
    itens: [{ id: 1, varianteSku: 'CAM-M', nomeProduto: 'Camisa', cor: 'Azul', tamanho: 'M', quantidade: 1, precoUnitario: 100 }],
    solicitacoesTroca: [],
  });
  assert.deepEqual(consultasAcompanhamento, [42]);
});

test('não permite acompanhar pedido com e-mail diferente', async () => {
  const { repositorio } = criarRepositorioDeTeste(criarPedidoAcompanhamento());
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(
    service.acompanhar({ pedidoId: 42, clienteEmail: 'outra@example.com' }),
    /Pedido não encontrado ou os dados informados não correspondem/
  );
});

test('rejeita e-mail inválido antes de consultar o repositório', async () => {
  const { repositorio, consultasAcompanhamento } = criarRepositorioDeTeste();
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(
    service.acompanhar({ pedidoId: 42, clienteEmail: 'email-inválido' }),
    /número de pedido e um e-mail válidos/
  );
  assert.deepEqual(consultasAcompanhamento, []);
});

test('confirma pagamento simulado somente para pedido pendente e e-mail correspondente', async () => {
  const pedidoPendente = {
    ...criarPedidoAcompanhamento(),
    status: 'PENDENTE_PAGAMENTO',
    pagoEm: null,
  } as PedidoComDetalhes;
  const { repositorio, pagamentosConfirmados } = criarRepositorioDeTeste(pedidoPendente);
  const emailsEnviados: number[] = [];
  const service = new PedidoServiceImpl(repositorio, {
    estaConfigurado: () => true,
    async enviarConfirmacao(pedido) { emailsEnviados.push(pedido.id); },
    async enviarAvisoEnvio() {},
    async enviarAtualizacao() {},
  });

  const pedidoPago = await service.confirmarPagamentoSimulado('42', {
    clienteEmail: ' ANA@example.com ',
  });

  assert.equal(pedidoPago.status, 'PAGO');
  assert.ok(pedidoPago.pagoEm instanceof Date);
  assert.deepEqual(pagamentosConfirmados, [42]);
  assert.deepEqual(emailsEnviados, [42]);
});

test('mantém o pagamento aprovado quando o provedor de e-mail falha', async () => {
  const pedidoPendente = {
    ...criarPedidoAcompanhamento(),
    status: 'PENDENTE_PAGAMENTO',
    pagoEm: null,
  } as PedidoComDetalhes;
  const { repositorio } = criarRepositorioDeTeste(pedidoPendente);
  const service = new PedidoServiceImpl(repositorio, {
    estaConfigurado: () => true,
    async enviarConfirmacao() { throw new Error('SMTP indisponível'); },
    async enviarAvisoEnvio() {},
    async enviarAtualizacao() {},
  });

  const pedidoPago = await service.confirmarPagamentoSimulado('42', {
    clienteEmail: 'ana@example.com',
  });

  assert.equal(pedidoPago.status, 'PAGO');
});

test('não espera o envio SMTP terminar para responder com o pagamento aprovado', async () => {
  const pedidoPendente = {
    ...criarPedidoAcompanhamento(),
    status: 'PENDENTE_PAGAMENTO',
    pagoEm: null,
  } as PedidoComDetalhes;
  const { repositorio } = criarRepositorioDeTeste(pedidoPendente);
  let informarInicio!: () => void;
  let liberarEmail!: () => void;
  const inicioDoEmail = new Promise<void>((resolve) => { informarInicio = resolve; });
  const emailDemorado = new Promise<void>((resolve) => { liberarEmail = resolve; });
  const service = new PedidoServiceImpl(repositorio, {
    estaConfigurado: () => true,
    async enviarConfirmacao() {
      informarInicio();
      await emailDemorado;
    },
    async enviarAvisoEnvio() {},
    async enviarAtualizacao() {},
  });

  const pedidoPago = await service.confirmarPagamentoSimulado('42', { clienteEmail: 'ana@example.com' });
  await inicioDoEmail;
  assert.equal(pedidoPago.status, 'PAGO');
  liberarEmail();
});

test('envia e-mail com rastreio depois que o envio é registrado', async () => {
  const { repositorio } = criarRepositorioDeTeste(criarPedidoAcompanhamento());
  const emailsDeEnvio: number[] = [];
  const service = new PedidoServiceImpl(repositorio, {
    estaConfigurado: () => true,
    async enviarConfirmacao() {},
    async enviarAvisoEnvio(pedido) { emailsDeEnvio.push(pedido.id); },
    async enviarAtualizacao() {},
  });

  const pedidoEnviado = await service.marcarEnviado('42', 'BR123456789');

  assert.equal(pedidoEnviado.status, 'ENVIADO');
  assert.equal(pedidoEnviado.codigoRastreio, 'BR123456789');
  assert.deepEqual(emailsDeEnvio, [42]);
});

test('cliente confirma recebimento com o e-mail usado na compra', async () => {
  const pedidoEntregue = {
    ...criarPedidoAcompanhamento(),
    status: 'ENTREGUE',
    entregueEm: new Date('2026-12-12T10:00:00.000Z'),
  } as PedidoComDetalhes;
  const { repositorio } = criarRepositorioDeTeste(pedidoEntregue);
  const service = new PedidoServiceImpl(repositorio);

  const confirmado = await service.confirmarRecebimentoCliente('42', {
    clienteEmail: ' ANA@example.com ',
  });

  assert.equal(confirmado.status, 'ENTREGUE');
  assert.ok(confirmado.recebimentoConfirmadoEm instanceof Date);
  assert.equal(confirmado.entregueEm?.getTime(), pedidoEntregue.entregueEm!.getTime());
});

test('não permite confirmar recebimento com e-mail diferente', async () => {
  const pedidoEntregue = {
    ...criarPedidoAcompanhamento(),
    status: 'ENTREGUE',
    entregueEm: new Date('2026-12-12T10:00:00.000Z'),
  } as PedidoComDetalhes;
  const { repositorio } = criarRepositorioDeTeste(pedidoEntregue);
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(
    service.confirmarRecebimentoCliente('42', { clienteEmail: 'outra@example.com' }),
    /Pedido não encontrado ou os dados informados não correspondem/
  );
});

test('registra solicitação de troca para um item específico e envia seus dados ao repositório', async () => {
  const pedidoEntregue = {
    ...criarPedidoAcompanhamento(),
    status: 'ENTREGUE',
    entregueEm: new Date(),
    recebimentoConfirmadoEm: null,
  } as PedidoComDetalhes;
  const { repositorio, solicitacoesCriadas } = criarRepositorioDeTeste(pedidoEntregue);
  const service = new PedidoServiceImpl(repositorio);

  const solicitacao = await service.solicitarTroca({
    pedidoId: 42,
    clienteEmail: ' ANA@example.com ',
    motivo: 'Preciso de outro tamanho',
    acaoDesejada: 'TROCA_TAMANHO',
    itemPedidoId: 1,
    quantidade: 1,
    varianteDesejadaSku: 'CAM-G',
  });

  assert.equal(solicitacao.id, 101);
  assert.equal(solicitacoesCriadas[0]!.pedidoId, 42);
  assert.equal(solicitacoesCriadas[0]!.itemPedidoId, 1);
  assert.equal(solicitacoesCriadas[0]!.varianteDesejadaSku, 'CAM-G');
});

test('usa a confirmação do cliente como início do prazo de pós-venda quando existir', async () => {
  const pedidoEntregue = {
    ...criarPedidoAcompanhamento(),
    status: 'ENTREGUE',
    entregueEm: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
    recebimentoConfirmadoEm: new Date(),
  } as PedidoComDetalhes;
  const { repositorio, solicitacoesCriadas } = criarRepositorioDeTeste(pedidoEntregue);
  const service = new PedidoServiceImpl(repositorio);

  await service.solicitarTroca({
    pedidoId: 42,
    clienteEmail: 'ana@example.com',
    motivo: 'Preciso de outro tamanho',
    acaoDesejada: 'TROCA_TAMANHO',
    itemPedidoId: 1,
    quantidade: 1,
    varianteDesejadaSku: 'CAM-G',
  });

  assert.equal(solicitacoesCriadas.length, 1);
});

test('recusa troca fora dos sete dias contados da confirmação ou entrega', async () => {
  const pedidoEntregue = {
    ...criarPedidoAcompanhamento(),
    status: 'ENTREGUE',
    entregueEm: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    recebimentoConfirmadoEm: null,
  } as PedidoComDetalhes;
  const { repositorio, solicitacoesCriadas } = criarRepositorioDeTeste(pedidoEntregue);
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(service.solicitarTroca({
    pedidoId: 42,
    clienteEmail: 'ana@example.com',
    motivo: 'Preciso de outro tamanho',
    acaoDesejada: 'TROCA_TAMANHO',
    itemPedidoId: 1,
    quantidade: 1,
    varianteDesejadaSku: 'CAM-G',
  }), /prazo de 7 dias/i);
  assert.equal(solicitacoesCriadas.length, 0);
});

test('não confirma pagamento quando o e-mail não corresponde ao pedido', async () => {
  const pedidoPendente = {
    ...criarPedidoAcompanhamento(),
    status: 'PENDENTE_PAGAMENTO',
    pagoEm: null,
  } as PedidoComDetalhes;
  const { repositorio, pagamentosConfirmados } = criarRepositorioDeTeste(pedidoPendente);
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(
    service.confirmarPagamentoSimulado('42', { clienteEmail: 'outra@example.com' }),
    /Pedido não encontrado ou os dados informados não correspondem/
  );
  assert.deepEqual(pagamentosConfirmados, []);
});

test('cancela pedido pendente somente com o e-mail da compra', async () => {
  const pedidoPendente = { ...criarPedidoAcompanhamento(), status: 'PENDENTE_PAGAMENTO' } as PedidoComDetalhes;
  const { repositorio, pedidosCancelados } = criarRepositorioDeTeste(pedidoPendente);
  const service = new PedidoServiceImpl(repositorio);

  const pedidoCancelado = await service.cancelarPedidoCliente('42', { clienteEmail: ' ANA@EXAMPLE.COM ' });
  assert.equal(pedidoCancelado.status, 'CANCELADO');
  assert.deepEqual(pedidosCancelados, [42]);
});

test('não cancela pedido pendente quando o e-mail é diferente', async () => {
  const pedidoPendente = { ...criarPedidoAcompanhamento(), status: 'PENDENTE_PAGAMENTO' } as PedidoComDetalhes;
  const { repositorio, pedidosCancelados } = criarRepositorioDeTeste(pedidoPendente);
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(
    service.cancelarPedidoCliente('42', { clienteEmail: 'outro@example.com' }),
    /Pedido não encontrado ou os dados informados não correspondem/
  );
  assert.deepEqual(pedidosCancelados, []);
});

test('rejeita dados de cliente inválidos antes de acessar o repository', async () => {
  const { repositorio, pedidosCriados } = criarRepositorioDeTeste();
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(
    service.criar({ clienteNome: 'Ana', clienteEmail: 'email-inválido' }),
    /Dados do cliente ou itens do pedido são inválidos/
  );
  assert.equal(pedidosCriados.length, 0);
});

test('normaliza os dados e mascara CPF antes de salvar o pedido', async () => {
  const { repositorio, pedidosCriados } = criarRepositorioDeTeste();
  const service = new PedidoServiceImpl(repositorio);

  await service.criar({
    clienteNome: ' Ana Silva ',
    clienteEmail: ' ANA@EXEMPLO.COM ',
    clienteCpf: '529.982.247-25',
    metodoPagamento: 'PIX',
    enderecoEntrega: {
      cep: ' 57000-000 ', logradouro: ' Rua das Flores ', numero: ' 10 ',
      complemento: ' Apto 2 ', bairro: ' Centro ', cidade: ' Maceió ', estado: 'al',
    },
    itens: [
      { varianteSku: ' CAM-M ', quantidade: 1 },
      { varianteSku: 'CAM-M', quantidade: 2 },
    ],
  });

  assert.deepEqual(pedidosCriados[0], {
    clienteNome: 'Ana Silva',
    clienteEmail: 'ana@exemplo.com',
    clienteCpf: '***.***.***-4725',
    metodoPagamento: 'PIX',
    enderecoEntrega: {
      cep: '57000000', logradouro: 'Rua das Flores', numero: '10',
      complemento: 'Apto 2',
      bairro: 'Centro', cidade: 'Maceió', estado: 'AL',
    },
    itens: [{ varianteSku: 'CAM-M', quantidade: 3 }],
  });
});

test('rejeita itens com quantidade inválida', async () => {
  const { repositorio, pedidosCriados } = criarRepositorioDeTeste();
  const service = new PedidoServiceImpl(repositorio);

  await assert.rejects(
    service.criar({
      clienteNome: 'Ana Silva',
      clienteEmail: 'ana@example.com',
      clienteCpf: '529.982.247-25',
      metodoPagamento: 'PIX',
      enderecoEntrega: {
        cep: '57000000', logradouro: 'Rua das Flores', numero: '10',
        bairro: 'Centro', cidade: 'Maceió', estado: 'AL',
      },
      itens: [{ varianteSku: 'CAM-M', quantidade: 0 }],
    }),
    /quantidade entre 1 e 100/
  );
  assert.equal(pedidosCriados.length, 0);
});

test('lista vendas por página e informa o total de páginas', async () => {
  const { repositorio, paginasConsultadas, cenarioPaginacao } = criarRepositorioDeTeste();
  cenarioPaginacao.total = 45;
  const service = new PedidoServiceImpl(repositorio);

  const pagina = await service.listarPaginado({ pagina: '2', porPagina: '10' });

  assert.equal(pagina.pagina, 2);
  assert.equal(pagina.totalPaginas, 5);
  assert.deepEqual(paginasConsultadas, [2]);
});

test('volta para a última página quando a pedida não existe mais', async () => {
  const { repositorio, paginasConsultadas, cenarioPaginacao } = criarRepositorioDeTeste();
  cenarioPaginacao.total = 12;
  const service = new PedidoServiceImpl(repositorio);

  const pagina = await service.listarPaginado({ pagina: '9' });

  assert.equal(pagina.pagina, 2);
  assert.deepEqual(paginasConsultadas, [9, 2]);
});
