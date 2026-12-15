# Atelier Moda

Projeto acadêmico de loja virtual. O sistema demonstra catálogo, variantes de produto, estoque, pedidos, painel administrativo e solicitações de troca. O pagamento é **simulado**: o pedido fica pendente até a aprovação manual da simulação, sem cobrança real.

## Requisitos

- Docker Desktop ou Docker Engine com Docker Compose
- Git, caso vá clonar o repositório

## Iniciar o projeto

Na pasta raiz do projeto, crie os arquivos de configuração locais:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Os arquivos `.env` contêm configurações locais e não devem ser enviados ao Git nem incluídos em ZIPs compartilhados. Para uma apresentação local, os valores de exemplo funcionam; troque a senha administrativa se outras pessoas tiverem acesso ao computador.

Os e-mails da demonstração vão para o **Mailpit**, uma caixa de entrada de teste que sobe junto com o `docker compose`: nenhuma mensagem sai para a internet e todas aparecem em http://localhost:8025. Para isso, use em `backend/.env` os valores de Mailpit indicados em `backend/.env.example`. Para enviar e-mails reais, preencha `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` e `EMAIL_FROM` em `backend/.env`. `SMTP_USER` e `SMTP_PASS` são opcionais, mas devem estar preenchidos juntos ou ambos vazios para um servidor local sem autenticação, como Mailpit. O sistema envia confirmação após o pagamento e atualizações de envio, entrega, cancelamento e pós-venda. Os e-mails saem em segundo plano e, se falharem, a operação do pedido continua registrada. Depois de alterar `.env`, recrie o backend com `docker compose up --build -d backend`.

Inicie os serviços:

```bash
docker compose up --build
```

Na primeira inicialização, o Docker cria o banco e o backend aplica as migrações antes de iniciar a API.

| Serviço | Endereço |
| --- | --- |
| Loja e painel | http://localhost:5173 |
| API | http://localhost:3333 |
| Banco PostgreSQL | localhost:5433 |
| E-mails de teste (Mailpit) | http://localhost:8025 |

Para abrir o painel, acesse http://localhost:5173/admin e use o `ADMIN_USER` e o `ADMIN_PASS` configurados em `backend/.env`. Depois, cadastre produtos para que apareçam na vitrine.

No checkout, o cliente informa contato e endereço, revisa os itens e valores e pode voltar para corrigir os dados. O frete é uma estimativa acadêmica calculada no backend pela UF de destino a partir de Maceió (AL), com frete grátis a partir de R$ 299,00. Ao criar o pedido, o sistema reserva o estoque por até 30 minutos. A aprovação é simulada e não movimenta dinheiro; pedidos pendentes podem ser retomados ou cancelados em **Acompanhar pedido**, informando número e e-mail. Se o pagamento não for confirmado no prazo, o sistema cancela o pedido e libera a reserva. Com a tela de acompanhamento aberta, o sistema verifica mudanças de status a cada 10 segundos e mostra um aviso simulado. O projeto não exige cadastro de cliente.

Após a confirmação do pagamento, o lojista registra o envio e o código de rastreio no painel. Com SMTP configurado, o cliente recebe um e-mail com o rastreio. Depois que o lojista registra a entrega simulada, o cliente pode confirmar o recebimento em **Acompanhar pedido**. Essa confirmação fica registrada separadamente da data da entrega. O cliente pode cancelar antes do envio; para pedido já pago, o sistema registra também um estorno simulado, incluindo o frete. Trocas por tamanho/cor e vale compras seguem a política acadêmica da loja e identificam o item solicitado. O arrependimento com devolução e estorno é um fluxo separado. Recebimento, troca, vale e estorno são registrados como simulação, sem transação financeira real.

Para parar os serviços sem apagar os dados do banco:

```bash
docker compose down
```

Não use `docker compose down -v` se quiser preservar o banco e as imagens enviadas.

## Rodar fora do Docker

Útil para desenvolver com recarga automática. Requer **Node.js 22** (o mesmo das imagens Docker e do Render). Só o banco (e, se quiser ver os e-mails, o Mailpit) roda no Docker:

```bash
docker compose up -d db mailpit
```

Em `backend/.env`, use os valores de `backend/.env.example` para rodar fora do Docker: `DATABASE_URL` apontando para `localhost:5433` (com o mesmo usuário e senha do `.env` da raiz) e, para o Mailpit, `SMTP_HOST="localhost"`. Depois, em dois terminais:

```bash
cd backend
npm install
npm run migrate:deploy   # aplica as migrações no banco
npm run dev              # gera o cliente do Prisma e sobe a API em http://localhost:3333
```

```bash
cd frontend
npm install
npm run dev              # loja em http://localhost:5173
```

Se o contêiner `frontend` estiver rodando, pare-o antes (`docker compose stop frontend`), porque ele também usa a porta 5173.

## Publicar na internet

Para apresentar em um endereço público usando serviços gratuitos (Vercel, Render, Neon e Brevo), siga o guia [docs/deploy.md](docs/deploy.md).

## Verificações

Os comandos abaixo podem ser executados nos diretórios indicados:

```bash
cd backend
npm run generate    # gera o cliente do Prisma em src/generated/ (o build e o dev já chamam)
npm test            # roda todos os arquivos test/**/*.test.ts (Node 22)
npm run typecheck   # checa os tipos dos testes
npm run build       # generate + compilação para dist/
```

```bash
cd frontend
npm run lint
npm run build
```

O cliente do Prisma (`backend/src/generated/`) não fica no Git: ele é gerado a partir de `prisma/schema.prisma` pelo `npm run generate`. Rode-o depois de clonar o projeto ou de mudar o schema; o `build`, o `dev` e o Dockerfile já fazem isso.

Os testes atuais cobrem validações de produto e pedidos, cálculo de frete, solicitação de troca, montagem dos e-mails, validação/máscara de CPF e expiração da sessão do painel (8 horas). Eles não substituem uma verificação manual do fluxo com o banco: cadastrar produto, comprar, confirmar entrega e solicitar troca.

## Organização do código

```text
frontend/src/
  App.tsx                composição: cabeçalho, telas e modais
  pages/                 telas completas (vitrine, trocas, acompanhamento, login e painel)
  components/layout/     cabeçalho e banner de notificação
  components/storefront/ modal de detalhes do produto
  components/cart/       sacola, checkout, revisão e pagamento simulado
  components/admin/      formulário, estoque, vendas e modal de variante do painel
  hooks/                 estado e ações da aplicação
  types/                 tipos compartilhados entre telas e componentes
  services/              chamadas HTTP para a API
  utils/                 formatação e textos de status
backend/src/
  server.ts              configuração do Express (CORS, JSON, rotas, erros) e rotina de expiração
  routes/                associação entre URL e controller (composition root)
  controllers/           entrada e resposta HTTP (produtos, pedidos, login do painel)
  services/              casos de uso: PedidoServiceImpl, TrocaServiceImpl, ProdutoServiceImpl
  services/email/        templates, envio (SMTP ou Brevo) e notificador em segundo plano
  repositories/          consultas e transações com o banco
  utils/                 regras puras (regrasPedido, regrasTroca), frete e CPF
  auth/                  sessões do painel (8 horas, em memória)
  middlewares/           autenticação do painel, upload, rate limit e tratador de erros
  generated/             cliente do Prisma (gerado, fora do Git)
backend/test/            testes automatizados, espelhando a estrutura de src/
```

No backend, tanto produtos quanto pedidos seguem o fluxo **rota → controller → service → repository**. As validações e regras de negócio que não dependem do banco ficam em funções puras (`utils/regrasPedido.ts` e `utils/regrasTroca.ts`); o pós-venda fica no `TrocaServiceImpl`, chamado pelo `PedidoServiceImpl`.

## Limites da demonstração

- A aprovação do pagamento e a baixa do estoque são simuladas; não existe integração financeira. Os e-mails são disparados sem esperar o SMTP, mas não há fila durável: falhas aparecem nos logs e não são reenviadas automaticamente após reinício do servidor.
- As sessões administrativas ficam na memória do backend e são encerradas quando ele reinicia.
- O CPF é validado no checkout, mas o sistema guarda e retorna somente os quatro últimos dígitos.

Consulte [`docs/documentação_tecnica.md`](docs/documenta%C3%A7%C3%A3o_tecnica.md) para requisitos e arquitetura e [`backend/DOCUMENTACAO_TECNICA.md`](backend/DOCUMENTACAO_TECNICA.md) para upload de imagens.
