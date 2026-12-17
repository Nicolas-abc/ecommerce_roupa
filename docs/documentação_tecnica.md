# Documentação Técnica e Especificação de Requisitos (AV2)
**Projeto:** Atelier Moda — Plataforma E-Commerce B2C de Vestuário
**Repositório Oficial:** https://github.com/Nicolas-abc/ecommerce_roupa

---

## 1. Apresentação e Equipe de Desenvolvimento

O **Atelier Moda** é uma aplicação web full-stack de comércio eletrônico B2C voltada ao varejo de moda e vestuário. O sistema contempla o ciclo completo de operação digital:

* **Vitrine Pública (`/`):** Catálogo editorial responsivo com busca textual, filtro por categoria, seleção de variantes por cor e tamanho (SKU), guia de medidas e sacola lateral. No checkout, o frete é estimado pela UF de destino a partir de Maceió (AL), com frete grátis acima do mínimo configurado.
* **Checkout Acadêmico e Pós-Venda:** A aprovação de pagamento, cancelamento, estorno, troca e vale são simulações, sem movimentar dinheiro. O estoque é reservado na criação do pedido e liberado ao cancelar ou expirar. Com SMTP configurado, o sistema envia e-mail após aprovação do pagamento e após registro do envio. O cliente acompanha o pedido e confirma o recebimento informando número e e-mail, sem criar conta.
* **Painel Administrativo (`/admin`):** Área restrita autenticada via token (`x-admin-token`) com indicadores executivos (KPIs), cadastro de produtos e SKUs, reposição de estoque, registro de envio e rastreio, confirmação de entrega e fluxo de recebimento e conclusão de solicitações pós-venda.

### Tabela 1.1 — Integrantes e Papéis Técnicos

| Integrante | Papel Técnico | Responsabilidades Principais |
| :--- | :--- | :--- |
| **Nicolas Andrey** | Desenvolvedor Full-Stack & Líder Técnico | Arquitetura geral do sistema, integração Frontend/Backend, regras de registro de pedidos e especificação do **UC01**. |
| **Marlos Cesar** | Desenvolvedor Frontend UI/UX & SPA | Implementação da vitrine pública, sacola lateral, responsividade em Tailwind CSS e especificação do **UC02**. |
| **Yuri Galvão** | Desenvolvedor Backend & Banco de Dados | Modelagem relacional no Prisma/PostgreSQL, endpoints RESTful, regras do CDC e especificação do **UC03**. |
| **Victor Galvão** | Engenheiro DevOps, Segurança & QA | Autenticação administrativa (`x-admin-token`), conteinerização Docker, testes e especificação do **UC04**. |

---

## 2. Arquitetura do Sistema (Padrão MVC / Camadas)

O sistema adota uma arquitetura **Cliente-Servidor (RESTful)** desacoplada em três camadas:

1. **Camada de Apresentação (`frontend/`):** Single Page Application (SPA) construída em **React 19 + TypeScript + Vite + Tailwind CSS 4**. O `App.tsx` só compõe a aplicação (cabeçalho, telas pela aba ativa e modais); `hooks/` concentra estado e ações da interface, `pages/` contém telas completas e `components/` contém as partes da interface, agrupadas em `layout/` (cabeçalho e notificação), `storefront/` (modal do produto), `cart/` (sacola, checkout, revisão e pagamento simulado) e `admin/` (formulário, estoque, vendas e modal de variante). As chamadas HTTP ficam centralizadas em `src/services/api.ts` utilizando `fetch` nativo.
2. **Camada de Aplicação e Domínio (`backend/`):** API RESTful em **Node.js + Express + TypeScript**, organizada em camadas (**Controller → Service → Repository**):
   * **Controllers (`src/controllers/`):** Recebem requisições HTTP, validam parâmetros e retornam códigos de status semânticos (`200`, `201`, `204`, `400`, `401`, `404`, `409`, `413`, `429`, `500`). O `AuthController` trata o login e o logout do painel.
   * **Services (`src/services/`):** Orquestram os casos de uso de produtos, pedidos (`PedidoServiceImpl`) e pós-venda (`TrocaServiceImpl`, acionado pelo serviço de pedidos). O `NotificadorPedido` (`services/email/`) dispara os e-mails em segundo plano.
   * **Regras puras (`src/utils/`):** `regrasPedido.ts` e `regrasTroca.ts` concentram validações de entrada, prazos (reserva de 30 minutos, pós-venda de 7 dias) e textos dos e-mails, sem acesso ao banco.
   * **Autenticação e middlewares:** `src/auth/adminSession.ts` guarda as sessões do painel (8 horas, em memória); `src/middlewares/` contém a proteção das rotas do painel, o upload de imagens, os limites de requisições e o tratador de erros final.
   * **Repositories (`src/repositories/`):** Isolam consultas e transações do Prisma por meio das interfaces `IProdutoRepository` e `IPedidoRepository`.
   * **Fluxos:** produtos usam `ProdutoController → ProdutoServiceImpl → ProdutoRepositoryImpl`; pedidos usam `PedidoController → PedidoServiceImpl → PedidoRepositoryImpl`; trocas usam `PedidoController → PedidoServiceImpl → TrocaServiceImpl → PedidoRepositoryImpl`.
   * **Testes e código gerado:** os testes automatizados ficam em `backend/test/` (espelhando `src/`) e rodam com `npm test`; o cliente do Prisma é gerado em `src/generated/` por `npm run generate` (chamado pelo `build` e pelo `dev`) e não é versionado.
3. **Camada de Persistência (PostgreSQL 16):** Banco de dados relacional executado em container Docker, garantindo integridade referencial e isolamento transacional.

---

## 3. Modelagem de Dados (Entidades e Relacionamentos)

| Entidade | Atributos Principais | Relacionamentos e Restrições |
| :--- | :--- | :--- |
| **Produto** | `id`, `nome`, `descricao`, `precoBase`, `categoria`, `composicaoTextil` | `1:N` com `VarianteProduto`. Agrupa variações físicas de cor e tamanho. |
| **VarianteProduto** | `id`, `sku` (Unique), `cor`, `tamanho`, `quantidadeEstoque`, `produtoId` | `N:1` com `Produto`. Controla o saldo individual por grade (`P`, `M`, `G`, `GG`). |
| **Pedido** | `id`, dados de contato, CPF mascarado, endereço, valores, status e datas de pagamento, expiração, envio, entrega, confirmação do cliente e estorno | `1:N` com `ItemPedido` e `1:N` com `SolicitacaoTroca`. O estoque fica reservado enquanto o pedido está pendente. |
| **ItemPedido** | `id`, `pedidoId`, `varianteSku`, `quantidade`, `precoUnitario` | Registra o SKU, a quantidade simulada no pedido e o preço unitário; o estoque é debitado durante a transação acadêmica. |
| **SolicitacaoTroca** | `id`, `pedidoId`, item e quantidade, variante desejada, motivo, ação e estado, código de postagem, datas e valores simulados | `N:1` com `Pedido` e opcionalmente com `ItemPedido`. Distingue troca/vale pela política da loja do arrependimento com estorno. |

---

## 4. Casos de Uso (UC01 – UC04)

### UC01 — Gestão de Catálogo e Controle de Estoque (`/admin`)
* **Ator Principal:** Administrador da Loja.
* **Pré-condição:** Sessão autenticada com `x-admin-token` válido (`UC04`).
* **Fluxo Principal:**
  1. O administrador preenche os dados do produto pai (`nome`, `descricao`, `precoBase`, `categoria`, `composicaoTextil`) e adiciona uma ou mais variantes (`sku`, `cor`, `tamanho`, `quantidadeEstoque`).
  2. O sistema valida a unicidade de cada código `sku` e persiste o catálogo via `POST /api/produtos`.
  3. Para reposição posterior, o administrador informa o novo saldo da variante e o sistema atualiza o estoque via `PATCH /api/produtos/variantes/:sku/estoque`.
  4. Para corrigir dados de uma peça já cadastrada, o administrador usa **Editar** no inventário; o sistema atualiza nome, preço, categoria, textos e, opcionalmente, a foto via `PATCH /api/produtos/:id`. Pedidos já feitos mantêm o preço pago.

### UC02 — Navegação na Vitrine e Registro de Pedido (`/`)
* **Ator Principal:** Cliente / Visitante.
* **Fluxo Principal:**
  1. O cliente navega pela vitrine pública, filtra por categoria ou busca textual e seleciona cor e tamanho disponíveis.
  2. No checkout, o cliente informa contato, endereço completo e forma de pagamento (*Lazy Registration*, sem necessidade de senha prévia).
  3. O sistema estima o frete no backend pela UF de destino usando Maceió (AL) como origem. Subtotal a partir de R$ 299,00 tem frete grátis. A tabela é uma simulação acadêmica, não uma cotação de transportadora.
  4. Antes de salvar, o cliente revisa produtos, endereço, forma de pagamento e valores; pode voltar para corrigir os dados.
  5. Ao confirmar, o backend confere o estoque e reserva as unidades na mesma transação. O pedido fica `PENDENTE_PAGAMENTO` por 30 minutos. Se o mesmo e-mail já tiver um pedido pendente válido, o sistema orienta o cliente a retomá-lo ou cancelá-lo; não cancela o pedido anterior em silêncio.
  6. Na etapa seguinte, o cliente aprova o pagamento simulado. O backend confirma que os produtos continuam ativos e muda o pedido para `PAGO`. Nenhum pagamento real é processado e o estoque reservado não é debitado uma segunda vez.
  7. Se um produto for desativado, a aprovação falha e o pedido continua pendente; o cliente pode cancelar e liberar a reserva (`POST /api/pedidos/:id/cancelar`). Pedidos pendentes também expiram automaticamente após 30 minutos.
  8. Se fechar ou atualizar a página, o cliente pode abrir **Acompanhar pedido**, informar número e e-mail e retomar ou cancelar o pedido pendente. Pode também cancelar um pedido pago antes do envio; nesse caso é registrado um estorno simulado do total, incluindo frete.
  9. Depois que o pagamento simulado é aprovado, o backend envia a confirmação por SMTP com número do pedido, data e hora da compra e aprovação, itens, quantidades, endereço de entrega, frete e total. Sem SMTP configurado, o pedido permanece aprovado e o backend registra que o e-mail não foi enviado.

### UC03 — Pós-Venda, Confirmação de Entrega e Trocas (CDC Art. 49)
* **Atores:** Administrador (confirmação de entrega) e Cliente (acompanhamento e solicitação de troca/devolução).
* **Fluxo Principal:**
  1. Após a compra, o cliente pode consultar o andamento informando o número do pedido e o e-mail usado no checkout (`POST /api/pedidos/consultar`).
  2. Enquanto a tela de acompanhamento está aberta, ela consulta a API a cada 10 segundos e mostra um aviso na página quando o status muda. Esse aviso é simulado; não é enviado por e-mail.
  3. O administrador registra o envio e código de rastreio (`PATCH /api/pedidos/:id/enviar`); o sistema envia ao cliente um e-mail com o código. Após o trânsito, o administrador registra a entrega simulada (`PATCH /api/pedidos/:id/entregar`).
  4. Após consultar o pedido, o cliente confirma que recebeu (`POST /api/pedidos/:id/confirmar-recebimento`), usando o e-mail da compra. A confirmação fica em `recebimentoConfirmadoEm`; ela não altera `entregueEm`, que registra quando a entrega foi marcada.
  5. O cliente pode pedir arrependimento com devolução e estorno em até **7 dias corridos** da confirmação do recebimento; se não confirmar, conta-se da entrega registrada pelo lojista. Troca por tamanho/cor e vale compras são opções da política simulada da loja e identificam item e quantidade.
  6. O sistema registra a solicitação (`POST /api/trocas`) e o código de postagem reversa. No painel, o lojista marca o recebimento e conclui: o estoque é atualizado e o sistema registra troca, vale ou estorno simulado. O estorno por arrependimento considera o valor total, inclusive o frete.

### UC04 — Autenticação Administrativa e Proteção de Rotas (`/admin`)
* **Ator Principal:** Administrador da Loja.
* **Fluxo Principal:**
  1. O administrador acessa `/admin` e insere a chave de acesso administrativa.
  2. O frontend envia e-mail e senha para `POST /api/admin/login`. O backend compara esses dados com `ADMIN_USER` e `ADMIN_PASS` do arquivo de ambiente e retorna um token aleatório.
  3. O frontend guarda esse token durante a sessão e envia o cabeçalho `x-admin-token` nas rotas protegidas. O backend mantém tokens ativos na memória por até 8 horas; ao expirar ou ao reiniciar a API, as sessões são encerradas e o painel pede um novo login. A configuração é adequada para a demonstração acadêmica.

---

## 5. Regras de Negócio (RN01 – RN15)

* **RN01 (Unicidade de SKU):** Nenhum código SKU pode ser cadastrado em duplicidade no banco de dados.
* **RN02 (Preços e Quantidades Positivas):** Todo produto deve possuir `precoBase > 0` e toda variante deve possuir `quantidadeEstoque >= 0`.
* **RN03 (Alerta de Estoque Baixo):** Variantes com saldo entre `1` e `3` unidades (`≤ 3 unidades`) exibem indicador visual de escassez na vitrine e no painel administrativo.
* **RN04 (Bloqueio de Item Esgotado):** Variantes com `quantidadeEstoque === 0` ficam indisponíveis para seleção e adição à sacola.
* **RN05 (Checkout acadêmico):** Ao criar `PENDENTE_PAGAMENTO`, o backend reserva o estoque na mesma transação. A aprovação simulada revalida que os produtos estão ativos e muda o estado para `PAGO`, sem debitar o estoque pela segunda vez. O estado não representa uma cobrança real.
* **RN05a (Cancelamento e expiração):** O cliente pode cancelar pedido pendente ou pago antes do envio usando o e-mail da compra. Pedido pago registra estorno simulado incluindo frete. Pendências expiram em 30 minutos e liberam o estoque reservado. A tentativa de pagamento verifica a validade apenas do pedido solicitado; uma rotina separada expira os demais.
* **RN06 (Lazy Registration):** O cliente não precisa criar conta ou senha para comprar; seus dados básicos são vinculados diretamente ao registro do pedido.
* **RN07 (Frete simulado):** Pedidos com subtotal igual ou superior a **R$ 299,00** recebem frete grátis. Abaixo desse valor, a tabela única no backend considera Maceió (AL) como origem: AL = R$ 14,90; demais estados do Nordeste = R$ 19,90; Sudeste = R$ 24,90; Centro-Oeste = R$ 29,90; Sul = R$ 34,90; Norte = R$ 39,90. São faixas acadêmicas por região, não uma cotação de transportadora.
* **RN08 (Envio):** Pedido pago precisa passar por `ENVIADO`, com data e código de rastreio, antes de ser marcado `ENTREGUE`.
* **RN09 (Pós-venda):** Trocas e vale compras seguem a política simulada da loja e apontam item/quantidade. A troca pode ser pela **mesma peça** (outra unidade, ex.: defeito), por outra cor/tamanho do mesmo produto ou por qualquer produto ativo com o **mesmo valor unitário** pago pelo item devolvido (validado no backend), sem diferença a pagar ou devolver. O arrependimento com estorno simulado é separado e aceito até **7 dias corridos** após a confirmação do cliente; sem confirmação, o prazo parte da entrega registrada.
* **RN10 (Devolução):** A conclusão de uma solicitação só ocorre depois que o lojista registra o recebimento. Troca, vale e estorno são simulações; o estoque é ajustado na conclusão.
* **RN11 (Postagem reversa):** Toda solicitação aceita gera um código de postagem reversa.
* **RN12 (Notificações):** Com SMTP configurado, o sistema envia e-mails após pagamento aprovado, envio com rastreio, entrega, cancelamento e registro/recebimento/conclusão de troca ou devolução. As mensagens são disparadas em segundo plano; falhas ficam no log e não desfazem a operação do pedido. Pedido pendente não recebe confirmação, conforme o fluxo de pagamento escolhido para a demonstração.
* **RN13 (Limite de tentativas):** Rotas públicas de criação de pedido, estimativa de frete, pagamento, cancelamento, recebimento, troca, consulta de pedido e login administrativo têm limites de requisições por IP para reduzir tentativas automatizadas.
* **RN14 (Isolamento de Rotas Administrativas):** Operações de escrita no catálogo, ajuste de estoque, envio, entrega, cancelamento administrativo e conclusão de solicitações exigem cabeçalho `x-admin-token` válido.
* **RN15 (Proteção de Segredos e CORS):** Credenciais (`DATABASE_URL`, `ADMIN_USER`, `ADMIN_PASS`, `SMTP_PASS`) ficam em arquivos `.env` ignorados pelo Git e não devem ser incluídas em ZIPs compartilhados. A API restringe origens via política CORS.

---

## 6. Contratos da API REST (`http://localhost:3333/api`)

### 6.1. Login administrativo

`POST /api/admin/login` recebe as credenciais configuradas em `ADMIN_USER` e `ADMIN_PASS`:

```json
{
  "email": "admin@example.com",
  "senha": "change-me"
}
```

Em caso de sucesso, a API retorna um token de sessão. As rotas administrativas recebem esse valor no cabeçalho `x-admin-token`.

### 6.2. Rotas principais

| Método | Rota | Acesso | Uso |
| --- | --- | --- | --- |
| `GET` | `/produtos` | Público | Lista produtos ativos e variantes. |
| `POST` | `/frete/estimativa` | Público | Estima frete pela UF de destino; aplica frete grátis conforme subtotal. |
| `POST` | `/pedidos` | Público | Cria pedido `PENDENTE_PAGAMENTO` e reserva o estoque por 30 minutos. |
| `POST` | `/pedidos/:id/pagamento-simulado` | Público, exige o e-mail usado na compra | Revalida produto ativo, aprova a simulação e marca `PAGO`. |
| `POST` | `/pedidos/:id/cancelar` | Público, exige o e-mail usado na compra | Cancela pedido pendente ou pago antes do envio; libera estoque e registra estorno simulado quando aplicável. |
| `POST` | `/pedidos/:id/confirmar-recebimento` | Público, exige o e-mail usado na compra | Registra quando o cliente confirma a entrega já marcada pelo lojista. |
| `POST` | `/pedidos/consultar` | Público, exige número do pedido e e-mail da compra | Retorna status e detalhes seguros para acompanhamento. |
| `POST` | `/trocas` | Público | Abre pedido de troca, vale ou arrependimento com devolução após entrega. |
| `GET` | `/pedidos` | Administrador | Lista pedidos. Com `pagina` na URL devolve só uma página: `?pagina=1&porPagina=10&busca=&status=&dataInicial=AAAA-MM-DD&dataFinal=AAAA-MM-DD` → `{ itens, total, pagina, porPagina, totalPaginas }` (máx. 50 por página; datas no horário de Brasília; busca por nº, nome ou e-mail). Sem `pagina`, devolve a lista inteira. |
| `GET` | `/pedidos/resumo` | Administrador | Totais do painel: `{ totalPedidos, faturamento, pendentes }`, onde `pendentes` são os pedidos com troca/devolução aguardando o lojista. |
| `POST` | `/produtos` | Administrador | Cadastra produto e variantes. |
| `PATCH` | `/produtos/:id` | Administrador | Edita nome, preço, categoria, composição, descrição e foto (SKUs e estoque não mudam por aqui). |
| `POST` | `/produtos/:id/variantes` | Administrador | Adiciona uma variante. |
| `PATCH` | `/produtos/variantes/:sku/estoque` | Administrador | Atualiza estoque. |
| `DELETE` | `/produtos/:id` | Administrador | Desativa produto. |
| `PATCH` | `/pedidos/:id/enviar` | Administrador | Registra envio e código de rastreio. |
| `PATCH` | `/pedidos/:id/entregar` | Administrador | Marca como entregue somente pedido enviado. |
| `POST` | `/pedidos/:id/cancelar-admin` | Administrador | Cancela antes do envio e registra estorno simulado, quando aplicável. |
| `PATCH` | `/trocas/:id/recebida` | Administrador | Registra recebimento do item devolvido. |
| `PATCH` | `/trocas/:id/concluir` | Administrador | Conclui a troca, vale ou estorno simulado e ajusta estoque. |

Para iniciar o ambiente local, veja o [guia da raiz do projeto](../README.md).
