---
title: "Especificação do Projeto de Software: E-Commerce de Moda e Vestuário (AV2) — versão alinhada ao código"
lang: pt-BR
---

**Disciplina:** Análise e Projeto de Sistemas / Engenharia de Software · **Projeto:** Plataforma E-Commerce para Marca de Roupas (Atelier Moda) · **Avaliação:** AV2 — Especificação Técnica e Arquitetural (Equipe) · **Repositório:** github.com/Nicolas-abc/ecommerce_roupa

> **Alterações desta versão:** o documento foi revisado contra o código atual do repositório (commit `b2a0ac0` da `main`). Regras, casos de uso, diagramas, endpoints e modelo de dados agora descrevem o que está implementado: pedido com **reserva de estoque e pagamento simulado em duas etapas** (`PENDENTE_PAGAMENTO → PAGO`), **frete regional por UF**, **envio com código de rastreio**, **cancelamento com estorno simulado**, **pós-venda por item** (troca, vale-compras ou arrependimento) e **notificações por e-mail** via `NotificadorPedido`. Itens da versão anterior que não existem no código (nota em PDF, `EmailLog`, `PedidoHistorico`, status `EM_SEPARACAO`) foram retirados. As diferenças, as correções aplicadas no código (RN02, RN03 e padrão de erros) e as limitações conhecidas estão na seção 6.

# 1. Apresentação, Objetivo, Escopo e Equipe

Este documento apresenta a especificação técnica da plataforma Atelier Moda, um sistema de comércio eletrônico B2C acadêmico voltado ao segmento de moda e vestuário. O pagamento é **simulado**: ao confirmar o checkout, o pedido é criado como `PENDENTE_PAGAMENTO` e o estoque fica reservado por 30 minutos; na etapa seguinte o cliente aprova o pagamento simulado e o pedido passa a `PAGO`. Nenhum valor real é cobrado ou estornado.

**Objetivo geral:** desenvolver uma plataforma web full-stack e responsiva para venda de vestuário que resolva o controle de grade por SKU (variações de cor e tamanho), a prevenção de vendas duplicadas em alta concorrência (transações serializáveis), o isolamento da gestão administrativa, a proteção de dados pessoais (LGPD), a conformidade com o direito de arrependimento do Art. 49 do CDC (Lei nº 8.078/1990) e a comunicação com o cliente por e-mail a cada etapa relevante do pedido.

**Escopo do sistema:**

- **Vitrine Pública (`/`):** catálogo responsivo, filtro por categoria, tamanho e cor, busca por nome ou composição têxtil, ordenação, favoritos (salvos no navegador), seleção de variantes, guia de medidas, sacola lateral e checkout com endereço (preenchimento por CEP), estimativa de frete por UF, revisão do pedido e pagamento simulado.
- **Acompanhar Pedido:** o cliente informa número do pedido e e-mail da compra para ver o andamento, retomar ou cancelar um pedido pendente, cancelar um pedido pago antes do envio e confirmar o recebimento. A tela consulta a API a cada 10 segundos enquanto está aberta.
- **Pós-Venda (CDC Art. 49 e política da loja):** troca por outra unidade, cor, tamanho ou produto de mesmo valor, vale-compras ou arrependimento com estorno simulado, em até 7 dias corridos, com verificação do e-mail da compra.
- **Módulo Administrativo Isolado (`/admin`):** autenticação por token (`x-admin-token`, sessão de 8 horas), KPIs, cadastro e edição de produtos com SKUs e imagem, ajuste de inventário, remoção lógica, painel de vendas paginado com busca e filtros, registro de envio com rastreio, confirmação de entrega, cancelamento e tratamento das solicitações de pós-venda (recebimento e conclusão).
- **Notificações por e-mail:** mensagens transacionais ao cliente (pagamento aprovado, envio, entrega, cancelamento e cada etapa do pós-venda), enviadas em segundo plano por SMTP (Mailpit em desenvolvimento) ou pela API HTTP do Brevo.

## 1.1 Divisão de Responsabilidades

| Membro | Papel técnico | Módulo sob responsabilidade | Caso de uso |
|---|---|---|---|
| Nicolas Andrey | Desenvolvedor Full-Stack e Líder Técnico | Arquitetura geral, integração front/back, gestão de catálogo e variantes (SKUs) | UC01: Cadastrar e Gerenciar Produtos e Variantes |
| Marlos Cesar | Desenvolvedor Frontend UI/UX e SPA | Vitrine, sacola, checkout, acompanhamento e responsividade | UC02: Realizar Checkout e Finalizar Pedido |
| Yuri Galvão | Desenvolvedor Backend e Banco de Dados | Modelagem Prisma/PostgreSQL, pós-venda (CDC), notificações por e-mail | UC03: Solicitar Troca ou Devolução; UC05: Notificar o Cliente sobre o Andamento do Pedido |
| Victor Galvão | Engenheiro DevOps, Segurança e QA | Autenticação administrativa, limites de requisições, Docker, testes | UC04: Autenticação Administrativa e Proteção de Rotas |

Equipe composta por 4 integrantes, igual a `docs/documentação_tecnica.md`. A atribuição do UC05 (notificações) ao Yuri Galvão, por ser backend, é uma sugestão: ajuste se a equipe dividiu de outra forma.

# 2. Catálogo de Regras de Negócio (RN01 – RN15)

## 2.1 Catálogo, Variantes e Inventário (UC01)

| Código | Regra | Descrição | Implementação |
|---|---|---|---|
| RN01 | Grade mínima | Nenhuma peça é cadastrada sem ao menos 1 variante com SKU, cor, tamanho e estoque válido (inteiro de 0 a 100.000). Preço base deve ser maior que zero. | `ProdutoServiceImpl.salvarProduto` (HTTP 400); `useAdminPanel.ts` inicia o formulário com uma linha de variante. |
| RN02 | Unicidade de SKU | Cada combinação produto/cor/tamanho tem um SKU exclusivo. Códigos já existentes no banco ou repetidos no mesmo cadastro são recusados. | `@unique` em `VarianteProduto.sku`; `normalizarSku` (`trim` + `toUpperCase`) em `ProdutoServiceImpl.salvarProduto` e `adicionarVariante` antes de `findBySku` e da gravação (HTTP 409); `toUpperCase()` também no painel (`useAdminPanel.ts`). Assim `cam-m` e `CAM-M` são o mesmo SKU. |
| RN03 | Alerta de estoque crítico | Saldo entre **1 e 3** (1 ≤ estoque ≤ 3): selo "Últimas X un." na vitrine, contagem em "SKUs Estoque Crítico" no painel e alertas no cadastro. Saldo 0 é *esgotado*, não crítico. | `ProductCard.tsx` e `ProductModal.tsx` (`> 0 && <= 3`); `kpis.criticos` em `useAdminPanel.ts` (`> 0 && <= 3`); `estoqueCritico` e `alertasEstoqueBaixo` em `ProdutoServiceImpl`. |
| RN04 | Bloqueio de variante esgotada | Saldo zero continua visível, mas a opção e o botão de adicionar ficam desabilitados. | `disabled={esgotado}` / `disabled={semEstoque}` em `ProductModal.tsx`; bloqueio em `adicionarNaSacola` (`useStorefront.ts`). |

## 2.2 Vendas, Sacola e Checkout (UC02)

| Código | Regra | Descrição | Implementação |
|---|---|---|---|
| RN05 | Reserva atômica de estoque (ACID) | Verificação de saldo, reserva (baixa) do estoque e gravação do pedido em uma única transação *Serializable*; qualquer falta de saldo desfaz tudo. O pedido nasce `PENDENTE_PAGAMENTO`, com `expiraEm` = agora + 30 min. | `prisma.$transaction(..., { isolationLevel: 'Serializable' })` em `PedidoRepositoryImpl.criar`, com `updateMany` condicional (`quantidadeEstoque >= qtd`); conflito = HTTP 409 (inclui erro P2034 do Prisma). |
| RN06 | Limites do pedido | Cliente não excede o saldo na sacola; servidor aceita 1–50 itens e até 100 un. por SKU (itens repetidos são somados). Só pode haver um pedido pendente válido por e-mail. | `useStorefront.ts`; `validarNovoPedido` (`utils/regrasPedido.ts`); verificação de pendente em `PedidoRepositoryImpl.criar` (HTTP 409). |
| RN07 | Política de frete | Subtotal ≥ R$ 299,00 → frete grátis. Abaixo disso, tabela por região com origem em Maceió/AL: AL R$ 14,90; demais Nordeste R$ 19,90; Sudeste R$ 24,90; Centro-Oeste R$ 29,90; Sul R$ 34,90; Norte R$ 39,90. Cálculo em centavos no servidor. | `services/frete.ts` (`calcularFreteCentavos`); `POST /api/frete/estimativa`; `PedidoRepositoryImpl.criar` grava `valorFrete` e `valorTotal`. O subtotal não é gravado: é obtido pela soma dos itens. |
| RN08 | Integridade do comprador e snapshot de preço | Nome (≥ 3), e-mail válido, CPF válido, endereço completo (CEP com 8 dígitos, logradouro, número, bairro, cidade e UF) e meio de pagamento (PIX, CARTAO_CREDITO, BOLETO). Preço, nome, cor e tamanho são copiados no momento da compra. | `validarNovoPedido`, `utils/cpf.ts`; snapshot em `ItemPedido`. |

## 2.3 Pós-Venda, Segurança, LGPD e Notificações (UC03/UC04/UC05)

| Código | Regra | Descrição | Implementação |
|---|---|---|---|
| RN09 | Prazo de pós-venda (CDC Art. 49) | Troca, vale ou arrependimento em até 7 dias corridos. O prazo conta da confirmação de recebimento pelo cliente (`recebimentoConfirmadoEm`) ou, se ela não existir, da entrega registrada pelo lojista (`entregueEm`). | `verificarPrazoPosVenda` (`utils/regrasTroca.ts`), chamado por `TrocaServiceImpl.solicitarTroca` (HTTP 400 se não entregue ou expirado). |
| RN10 | Ciclo de vida do pedido | `PENDENTE_PAGAMENTO → PAGO → ENVIADO → ENTREGUE`. O envio exige código de rastreio (5 a 40 caracteres, único). A entrega só é aceita a partir de `ENVIADO` e grava `entregueEm` uma única vez. Após a entrega: `TROCA_SOLICITADA → TROCA_CONCLUIDA` ou `VALE_EMITIDO`; `DEVOLUCAO_SOLICITADA → REEMBOLSADO`. | `PATCH /pedidos/:id/enviar` e `PATCH /pedidos/:id/entregar` (repetição ou transição inválida = HTTP 409); `updateMany` condicional por status em `PedidoRepositoryImpl`. |
| RN11 | Isolamento da rota administrativa e limite de tentativas | `/admin` exige login; credenciais comparadas em tempo constante com `ADMIN_USER`/`ADMIN_PASS`; token aleatório de 32 bytes em `x-admin-token`, válido por 8 horas e revogado no logout. Rotas públicas e o login têm limite de requisições por IP. | `POST /api/admin/login`; `auth/adminSession.ts`; `middlewares/adminAuth.ts` (HTTP 401); `middlewares/rateLimits.ts` (HTTP 429). *Limitação conhecida:* sessões em memória, encerradas quando a API reinicia. |
| RN12 | Proteção de dados (LGPD) | `GET /api/produtos` nunca expõe clientes; listagem de pedidos é restrita ao admin; CPF é gravado já mascarado (`***.***.***-1234`); a consulta pública do pedido não devolve CPF. | `mascararCpf` em `validarNovoPedido` e `protegerCpf` no `PedidoController`; `montarAcompanhamento`; migração `mascarar_cpf_pedidos`. |
| RN13 | Solicitação única, titularidade e troca de mesmo valor | Só quem informa o e-mail da compra pode abrir a solicitação; um pedido `ENTREGUE` admite uma única solicitação (o status muda na mesma transação). Troca e vale exigem item, quantidade (até a comprada) e motivo com ao menos 10 caracteres; a troca pode ser pela mesma peça, outra cor/tamanho do mesmo produto ou outro produto ativo de **mesmo valor unitário**. O arrependimento devolve o pedido inteiro. | Comparação de e-mail (HTTP 404, sem revelar se o pedido existe); transação serializável em `criarSolicitacaoTroca` (HTTP 409); `trocaTemMesmoValor`. No banco a relação é 1:N (`SolicitacaoTroca[]`); o limite de uma é garantido pela transição de status. |
| RN14 | Notificação por e-mail | O cliente recebe e-mail quando: o pagamento é aprovado (com itens, endereço, frete e total), o pedido é enviado (com rastreio), é entregue, é cancelado (pelo cliente, pelo lojista ou por expiração) e quando a solicitação de pós-venda é registrada, recebida e concluída. Pedido pendente não recebe confirmação. O envio é em segundo plano: **falha de envio nunca desfaz nem trava o pedido** e é registrada no log do servidor. | `services/email/NotificadorPedido.ts` (`enviarEmSegundoPlano`); `EmailPedidoSender.ts` (nodemailer ou API Brevo); templates `pedidoCriadoTemplate.ts`, `pedidoEnviadoTemplate.ts`, `atualizacaoPedidoTemplate.ts`. Sem SMTP/Brevo configurado, apenas registra aviso no console. |
| RN15 | Pagamento simulado, cancelamento e expiração | A aprovação simulada só vale para pedido `PENDENTE_PAGAMENTO` dentro do prazo e revalida que os produtos continuam ativos (sem nova baixa de estoque). O cliente pode cancelar pedido pendente ou pago antes do envio; o lojista também. Cancelar devolve o estoque; cancelar pedido pago registra estorno simulado do total, incluindo frete. Pendentes com mais de 30 minutos são cancelados por uma rotina que roda a cada minuto. | `PedidoServiceImpl.confirmarPagamentoSimulado`, `cancelarPedidoCliente`, `cancelarPedidoAdmin`, `expirarPedidosPendentes`; `PedidoRepositoryImpl.cancelarPedido`; `setInterval` de 60 s em `server.ts`. |

# 3. Casos de Uso

## 3.1 UC01 — Cadastrar e Gerenciar Produtos e Variantes

- **Ator:** Administrador/Lojista · **Responsável:** Nicolas Andrey
- **Pré-condição:** login em `/admin` concluído (UC04), com token `x-admin-token`.
- **Pós-condição:** produto e variantes persistidos e visíveis na vitrine.

**Fluxo principal:** (1) login e painel de KPIs; (2) preencher nome, preço base, categoria, composição, descrição e imagem (JPG/PNG/WEBP até 5 MB); (3) informar SKU, cor, tamanho e estoque de uma ou mais variantes; (4) salvar → `POST /api/produtos` (multipart); (5) `adminAuth` valida o token, o controller confere a assinatura binária da imagem, o service aplica RN01/RN02 e o repository grava produto, variantes e imagem (tabela `ImagemProduto`); (6) HTTP 201 com alertas de estoque crítico (RN03).

**Alternativos:** FA01 ajuste de estoque (`PATCH /api/produtos/variantes/:sku/estoque`) ou nova variante (`POST /api/produtos/:id/variantes`); FA02 edição de dados e foto (`PATCH /api/produtos/:id`; SKUs e estoque não mudam por aqui e pedidos antigos mantêm o preço pago); FA03 remoção lógica (`DELETE /api/produtos/:id`, `ativo = false`); FA04 **acompanhar pedido** no painel de vendas (paginado, com busca e filtros por status e data): *Registrar envio* com código de rastreio (`PATCH /api/pedidos/:id/enviar`), *Confirmar entrega* (`PATCH /api/pedidos/:id/entregar`) ou *Cancelar* antes do envio (`POST /api/pedidos/:id/cancelar-admin`), cada ação notificando o cliente (UC05); a entrega inicia o prazo da RN09; FA05 tratar pós-venda: *Marcar recebido* (`PATCH /api/trocas/:id/recebida`) e *Concluir* (`PATCH /api/trocas/:id/concluir`), que ajusta o estoque e registra troca, vale ou estorno simulado.

**Exceção:** FE01 sem token → 401; FE02 SKU duplicado → 409 / dados inválidos → 400; FE03 imagem inválida → 400 / acima de 5 MB → 413; FE04 transição de pedido inválida → 409.

**Regras:** RN01, RN02, RN03, RN04, RN10, RN11, RN15.

## 3.2 UC02 — Realizar Checkout e Finalizar Pedido

- **Ator:** Cliente · **Responsável:** Marlos Cesar · **Pré-condição:** existe produto ativo com variante de saldo > 0.
- **Pós-condição:** pedido `PAGO`, estoque decrementado, número do pedido exibido e e-mail de confirmação disparado.

**Fluxo principal:** (1) navegar, filtrar e escolher cor/tamanho; (2) adicionar à sacola (subtotal); (3) *Ir para Pagamento*: nome, e-mail, CPF, endereço (CEP preenche logradouro, bairro, cidade e UF) e forma de pagamento; o frete é estimado pela UF (`POST /api/frete/estimativa`); (4) revisar produtos, endereço, pagamento e valores; (5) confirmar → `POST /api/pedidos`; `validarNovoPedido` valida (RN08) e mascara o CPF; o repository abre a transação *Serializable*, recusa se houver pedido pendente para o e-mail, reserva o estoque, calcula frete/total e grava `Pedido` `PENDENTE_PAGAMENTO` e `ItemPedido` (RN05–RN07); (6) HTTP 201 e etapa de pagamento simulado; (7) *Aprovar pagamento* → `POST /api/pedidos/:id/pagamento-simulado` com o e-mail da compra; o pedido passa a `PAGO`; (8) sacola limpa e número do pedido exibido; (9) o e-mail de confirmação é enviado em segundo plano (RN14) sem bloquear a resposta.

**Alternativos/Exceção:** FA01 controle de quantidade na sacola; FA02 cancelar o pedido pendente (`POST /api/pedidos/:id/cancelar`) ou retomá-lo depois em *Acompanhar pedido*; FA03 cancelar pedido pago antes do envio (estorno simulado); FE01 concorrência ou falta de saldo → rollback + 409; FE02 dados inválidos → 400; FE03 SKU inexistente → 404 / produto inativo → 409; FE04 já existe pedido pendente para o e-mail → 409; FE05 prazo de 30 min esgotado → pedido cancelado e estoque liberado (409); FE06 falha no envio do e-mail → pedido mantido, falha registrada no log; FE07 excesso de requisições → 429.

**Regras:** RN04, RN05, RN06, RN07, RN08, RN12, RN14, RN15.

## 3.3 UC03 — Solicitar Troca ou Devolução (Logística Reversa)

- **Ator:** Cliente · **Responsável:** Yuri Galvão · **Pré-condição:** pedido `ENTREGUE`, dentro de 7 dias (RN09) e sem solicitação aberta.
- **Pós-condição:** `SolicitacaoTroca` gravada com status `SOLICITADA`, pedido em `TROCA_SOLICITADA` ou `DEVOLUCAO_SOLICITADA`, código `REV-XXXXXX-BR` exibido e enviado por e-mail.

**Fluxo principal:** (1) aba *Trocas & Devoluções (7 Dias)*; (2) número do pedido, e-mail da compra e ação: `TROCA_TAMANHO`, `VALE_COMPRAS` ou `ARREPENDIMENTO_REEMBOLSO`; para troca e vale, item, quantidade e motivo (≥ 10 caracteres); para troca, a variante desejada; (3) *Gerar Autorização de Postagem* → `POST /api/trocas`; (4) `TrocaServiceImpl` localiza o pedido, confere e-mail, entrega e prazo; (5) o repository, na mesma transação serializável, confere item, quantidade e mesmo valor (troca), altera o status do pedido e cria a solicitação; (6) protocolo exibido e e-mail enviado; (7) depois, o lojista marca o recebimento e conclui (UC01 FA05), e o cliente recebe e-mail em cada etapa.

**Exceções:** FE01 não entregue → 400; FE02 > 7 dias → 400; FE03 pedido/e-mail não correspondem → 404 (sem revelar se o pedido existe); FE04 já existente ou pedido não elegível → 409; FE05 dados inválidos ou item que não pertence ao pedido → 400; FE06 produto de troca indisponível ou de valor diferente → 409.

**Regras:** RN09, RN10, RN12, RN13, RN14.

## 3.4 UC04 — Autenticação Administrativa e Proteção de Rotas

- **Ator principal:** Administrador da Loja · **Responsável:** Victor Galvão
- **Pós-condição:** token de sessão ativo; rotas administrativas liberadas até o logout, até 8 horas ou até o reinício da API.

**Fluxo principal:** (1) o administrador acessa `/admin`; (2) informa e-mail e senha, enviados a `POST /api/admin/login`; (3) o backend compara com `ADMIN_USER`/`ADMIN_PASS` em tempo constante (`timingSafeEqual`) e devolve um token aleatório; (4) o frontend guarda o token em `sessionStorage` e o envia em `x-admin-token`; (5) `adminAuth` valida o token e a validade em cada rota protegida; (6) no logout, `POST /api/admin/logout` revoga o token.

**Exceções:** FE01 credenciais inválidas → 401; FE02 token ausente, inválido, expirado ou revogado → 401 (o frontend descarta o token e pede novo login); FE03 mais de 10 tentativas erradas em 15 minutos → 429. *Limitação conhecida:* sessões em memória, encerradas quando a API reinicia.

**Regras:** RN11, RN12.

## 3.5 UC05 — Notificar o Cliente sobre o Andamento do Pedido

- **Responsável:** Yuri Galvão · **Ator principal:** Sistema (acionado por eventos do cliente, do lojista ou da rotina de expiração) · **Ator secundário:** Servidor SMTP ou API Brevo.
- **Pré-condição:** pedido existente com e-mail válido (RN08) e envio configurado (`SMTP_HOST`/`SMTP_PORT`/`EMAIL_FROM` ou `BREVO_API_KEY`/`EMAIL_FROM`).
- **Pós-condição:** e-mail entregue ao provedor; em caso de falha, registro no log do servidor.

**Fluxo principal:** (1) ocorre um evento (pagamento aprovado, envio, entrega, cancelamento ou etapa de pós-venda); (2) `PedidoServiceImpl` ou `TrocaServiceImpl` chama o `NotificadorPedido` sem aguardar; (3) o notificador agenda o envio em segundo plano; (4) o template monta o e-mail em HTML e texto, com o conteúdo do cliente escapado; (5) `SmtpEmailPedidoSender` envia por nodemailer ou pela API HTTPS do Brevo; (6) a resposta HTTP ao usuário já foi devolvida e não depende do envio.

**Exceção:** FE01 SMTP/Brevo indisponível ou com erro → falha registrada no console; o pedido não é afetado. FE02 envio não configurado → aviso no console e nenhum e-mail.

**Regras:** RN12, RN14.

# 4. Modelagem UML

## 4.1 Diagrama de Atividades — Checkout (UC02)

![Diagrama de atividades do checkout](diagramas/atividades.png){width=88%}

## 4.2 Diagrama de Classes VCP

Repositórios marcados como `<<Repository>>`; relação Pedido–SolicitacaoTroca `0..*` (limite de 1 pela RN13); pós-venda separado em `TrocaServiceImpl` (interface `ITrocaService`, estendida por `IPedidoService`); notificações em `NotificadorPedido` e `IEmailPedidoSender`.

![Diagrama de classes](diagramas/classes.png){width=100%}

## 4.3 Diagramas de Interação

**A) Sequência — Checkout com pagamento simulado e e-mail (UC02/UC05)**

![Diagrama de sequência do checkout](diagramas/sequencia.png){width=92%}

**B) Comunicação — Troca/Devolução em 7 dias (UC03)**

![Diagrama de comunicação da troca](diagramas/troca.png){width=75%}

## 4.4 Diagramas de Estados

**A) Pedido**

![Diagrama de estados do pedido](diagramas/estados.png){width=92%}

**B) Solicitação de pós-venda**

![Diagrama de estados da solicitação](diagramas/estados_solicitacao.png){width=90%}

# 5. Arquitetura

## 5.1 Padrão e tecnologias

MVC cliente-servidor RESTful, com camadas Service e Repository desacopladas por interfaces e injeção de dependência no Composition Root (`backend/src/routes/index.ts`). Regras puras (sem banco nem e-mail) ficam em `backend/src/utils/`.

- **View:** React 19 + TypeScript + Tailwind CSS 4 + Vite; estado em hooks (`useStorefront`, `useAdminPanel`, `useExchangePortal`, `useOrderTracking`, `useVendasAdmin`, `useFavoritos`, `useAppController`).
- **Controller:** Node.js + Express 5 + TypeScript; `AuthController`, `ProdutoController`, `PedidoController`; middlewares de autenticação, limite de requisições (`express-rate-limit`), upload com Multer e tratador de erros.
- **Model:** PostgreSQL 16 + Prisma ORM 7 (`@prisma/adapter-pg`); serviços de domínio (`ProdutoServiceImpl`, `PedidoServiceImpl`, `TrocaServiceImpl`) e repositórios.
- **Notificações:** `nodemailer` (SMTP) ou API HTTP do Brevo.
- **Infraestrutura:** Docker Compose com banco (5433), API (3333), loja/painel (5173) e Mailpit (caixa de e-mail de teste: web 8025, SMTP 1025). Migrações aplicadas ao iniciar a API.
- **Testes:** `node --test` com `tsx` no backend (`backend/test/`) e Vitest + Testing Library no frontend.

## 5.2 Mapeamento MVC

| Camada | Diretório/arquivo | Responsabilidade |
|---|---|---|
| View | `frontend/src/App.tsx`, `pages/`, `components/` (`layout`, `storefront`, `cart`, `admin`, `ui`), `hooks/`, `services/api.ts` | Interface, filtros, sacola, checkout, acompanhamento, SPA e consumo da API. |
| Controller | `backend/src/routes/index.ts`, `middlewares/`, `auth/`, `controllers/` | Requisições HTTP, token admin, limites, upload e tradução de erros. Todas as respostas de erro usam a chave `erro` (`{ "erro": "mensagem" }`). |
| Model | `backend/src/services/`, `services/email/`, `repositories/`, `utils/`, `lib/prisma.ts`, `prisma/schema.prisma` | Regras de negócio, transações, persistência e envio de e-mail. |

## 5.3 Diagrama de Pacotes

![Diagrama de pacotes](diagramas/pacotes.png){width=80%}

## 5.4 Endpoints da API REST (`http://localhost:3333/api`)

| Método | Rota | Acesso | Finalidade |
|---|---|---|---|
| POST | `/admin/login` | Público (10 tentativas erradas/15 min) | Autentica o lojista e emite o token |
| POST | `/admin/logout` | Admin | Revoga o token |
| GET | `/produtos` | Público | Lista o catálogo (sem dados pessoais) |
| POST | `/produtos` | Admin | Cadastra produto com variantes e imagem |
| PATCH | `/produtos/:id` | Admin | Edita nome, preço, categoria, textos e foto |
| POST | `/produtos/:id/variantes` | Admin | Adiciona variante |
| PATCH | `/produtos/variantes/:sku/estoque` | Admin | Ajusta saldo de um SKU |
| DELETE | `/produtos/:id` | Admin | Desativa produto (exclusão lógica) |
| GET | `/uploads/:arquivo` | Público | Serve a imagem do produto salva no banco |
| POST | `/frete/estimativa` | Público | Estima o frete pela UF e subtotal |
| POST | `/pedidos` | Público | Cria pedido `PENDENTE_PAGAMENTO` e reserva o estoque por 30 min |
| POST | `/pedidos/:id/pagamento-simulado` | Público (e-mail da compra) | Aprova o pagamento simulado (`PAGO`) e dispara o e-mail |
| POST | `/pedidos/:id/cancelar` | Público (e-mail da compra) | Cancela pendente ou pago antes do envio; libera estoque e registra estorno simulado |
| POST | `/pedidos/:id/confirmar-recebimento` | Público (e-mail da compra) | Registra a confirmação de recebimento do cliente |
| POST | `/pedidos/consultar` | Público (nº + e-mail) | Retorna status e detalhes sem CPF |
| GET | `/pedidos` | Admin | Lista pedidos; com `?pagina=` devolve página com filtros (`busca`, `status`, `dataInicial`, `dataFinal`, `porPagina` até 50) |
| GET | `/pedidos/resumo` | Admin | Totais do painel e solicitações pendentes |
| PATCH | `/pedidos/:id/enviar` | Admin | Corpo `{ "codigoRastreio": "..." }`; registra envio e notifica o cliente |
| PATCH | `/pedidos/:id/entregar` | Admin | Confirma entrega de pedido enviado, grava `entregueEm` e notifica |
| POST | `/pedidos/:id/cancelar-admin` | Admin | Cancela antes do envio, com estorno simulado quando pago |
| POST | `/trocas` | Público | Abre troca, vale ou arrependimento e envia o código por e-mail |
| PATCH | `/trocas/:id/recebida` | Admin | Registra o recebimento do item devolvido |
| PATCH | `/trocas/:id/concluir` | Admin | Conclui troca, vale ou estorno simulado e ajusta estoque |

## 5.5 Modelo de dados

- **Produto**(`id`, `nome`, `descricao`, `precoBase` Decimal(10,2), `categoria`, `composicaoTextil`, `imagemUrl`, `ativo`, `criadoEm`) — 1:N com `VarianteProduto`.
- **VarianteProduto**(`id`, `sku` único, `cor`, `tamanho`, `quantidadeEstoque`, `imagemUrl`, `produtoId`).
- **ImagemProduto**(`id`, `mimeType`, `dados` Bytes, `criadoEm`) — imagens enviadas pelo painel ficam no banco.
- **Pedido**(`id`, `clienteNome`, `clienteEmail`, `clienteCpf` mascarado, `metodoPagamento`, `status`, `valorFrete`, `valorTotal`, endereço: `enderecoCep`, `enderecoLogradouro`, `enderecoNumero`, `enderecoComplemento`, `enderecoBairro`, `enderecoCidade`, `enderecoEstado`; datas: `criadoEm`, `expiraEm`, `pagoEm`, `enviadoEm`, `entregueEm`, `recebimentoConfirmadoEm`, `canceladoEm`, `estornadoEm`; `codigoRastreio` único, `estoqueBaixado`, `valorEstornado`) — 1:N com `ItemPedido` e `SolicitacaoTroca`.
- **ItemPedido**(`id`, `pedidoId`, `varianteSku`, `nomeProduto`, `cor`, `tamanho`, `quantidade`, `precoUnitario`).
- **SolicitacaoTroca**(`id`, `pedidoId`, `itemPedidoId`, `quantidade`, `varianteDesejadaSku`, `motivo`, `acaoDesejada`, `status` (`SOLICITADA`/`RECEBIDA`/`CONCLUIDA`), `codigoPostagem`, `recebidoEm`, `concluidaEm`, `valorReembolsado`, `valorVale`, `codigoVale`, `criadoEm`).
- **Migrações:** `init`, `pedido_pendente_pagamento`, `simulated_payment_default`, `mascarar_cpf_pedidos`, `pedido_pagamento_simulado`, `endereco_frete_pedido`, `cancelar_pedido_pendente`, `fluxos_pedido_troca_envio_expiracao`, `confirmacao_recebimento_cliente`, `imagens_produto_no_banco`.
- **Variáveis de ambiente:** `DATABASE_URL`, `PORT`, `ADMIN_USER`, `ADMIN_PASS`, `CORS_ORIGINS`, `PUBLIC_API_URL`, `TRUST_PROXY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `BREVO_API_KEY` (modelo em `backend/.env.example`).

# 6. Alterações em relação à versão anterior e limitações conhecidas

## 6.1 O que mudou neste documento

| # | Onde | Versão anterior | Agora (conforme o código) |
|---|---|---|---|
| 1 | Fluxo de compra / RN05 / RN15 | Pedido nascia `PAGO`; `PENDENTE_PAGAMENTO` era tratado como status sem uso. | Pedido nasce `PENDENTE_PAGAMENTO` com reserva de 30 min; pagamento simulado em etapa separada; cancelamento e expiração automática. |
| 2 | RN07 | Frete fixo de R$ 24,90; `valorSubtotal` gravado no pedido. | Frete por região a partir de Maceió/AL; o pedido grava `valorFrete` e `valorTotal` (subtotal = soma dos itens). |
| 3 | RN08 | Sem endereço. | Endereço completo obrigatório, com CEP e UF. |
| 4 | RN10 / diagrama de estados | `EM_SEPARACAO` e `PATCH /pedidos/:id/status`; entrega aceita a partir de PAGO. | Não há separação; envio com rastreio (`PATCH /enviar`); entrega só a partir de `ENVIADO`; novos estados de cancelamento e pós-venda. |
| 5 | RN11 | "Sessões sem expiração por tempo". | Sessão de 8 horas e limite de requisições por IP. |
| 6 | RN13 / UC03 | Solicitação do pedido inteiro. | Troca e vale por item e quantidade, com troca de mesmo valor; arrependimento do pedido inteiro; recebimento e conclusão pelo lojista. |
| 7 | RN14 / UC05 | `NotificacaoServiceImpl` com fila por pedido, `SmtpMailer`, `EmailLog`, `MAIL_FROM`. | `NotificadorPedido` + `SmtpEmailPedidoSender` (SMTP ou Brevo), sem fila nem tabela de log; falhas vão para o console; variável `EMAIL_FROM`. |
| 8 | RN15 (antiga) | Nota/comprovante em PDF anexado (`pdfkit`). | Não implementado; removido. O e-mail de confirmação traz itens, endereço, frete e total no corpo. |
| 9 | Modelo de dados | `PedidoHistorico`, `EmailLog`, migração `notificacoes_email`. | Não existem; as datas de cada etapa ficam em colunas do `Pedido`. Incluída a tabela `ImagemProduto`. |
| 10 | Endpoints | 10 rotas. | 23 rotas (seção 5.4). |
| 11 | Diagramas | Classes, sequência, comunicação, estados e pacotes da versão anterior. | Todos refeitos com `TrocaServiceImpl`, `NotificadorPedido`, `utils/` e os novos estados. |

## 6.2 Correções aplicadas no código nesta revisão

| # | Onde | Problema encontrado | Correção |
|---|---|---|---|
| 1 | RN02 / código | Maiúsculas só no frontend: a API aceitava `cam-m` e `CAM-M` como SKUs distintos. | `normalizarSku` em `ProdutoServiceImpl` (cadastro e nova variante); testes em `ProdutoServiceImpl.test.ts`. |
| 2 | RN03 / código | KPI "SKUs Estoque Crítico" e `alertasEstoqueBaixo` contavam saldo 0 (`<= 3`). | `> 0 && <= 3` em `useAdminPanel.ts` e `estoqueCritico` em `ProdutoServiceImpl`; teste do alerta. |
| 3 | Controllers | `PedidoController`, `AuthController` e `rateLimits` respondiam `{ error }`; os demais `{ erro }`. | Padronizado em `erro`; o frontend continua aceitando as duas chaves. |

## 6.3 Limitações conhecidas

| # | Onde | Situação | Sugestão |
|---|---|---|---|
| 1 | RN11 | Sessões do painel ficam em memória e terminam quando a API reinicia. | Persistir sessões (banco ou Redis) se houver mais de uma instância. |
| 2 | RN02 | SKUs gravados em minúsculas antes desta correção continuam como estão no banco. | Rodar uma atualização única para maiúsculas, se houver algum. |
| 3 | Segurança | Arquivos `.env` estão no `.gitignore`, mas não devem ir em ZIPs compartilhados. | Trocar `ADMIN_PASS` se algum `.env` tiver sido compartilhado. |
