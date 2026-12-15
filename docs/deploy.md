# Publicação gratuita (Vercel + Render + Neon + Mailtrap)

Este guia publica o Atelier Moda em serviços gratuitos para apresentação:

| Parte | Serviço | Endereço de exemplo |
| --- | --- | --- |
| Loja e painel | Vercel | `https://ateliermoda.me` |
| API | Render (Web Service, plano Free) | `https://api.ateliermoda.me` |
| Banco PostgreSQL | Neon (plano Free) | — |
| E-mails de teste | Mailtrap Email Sandbox | caixa de entrada no site do Mailtrap |

Faça os passos na ordem: cada serviço precisa do endereço do anterior.

## Limitações do plano gratuito

- **A API "dorme"** após 15 minutos sem acesso. O primeiro acesso depois disso leva cerca de 1 minuto. **Abra a loja alguns minutos antes de apresentar.**
- **O Render grátis bloqueia as portas de e-mail 25, 465 e 587.** Por isso o envio usa o Mailtrap na porta **2525**. O Mailpit funciona apenas no ambiente local com Docker.
- **O disco da API é temporário.** As imagens de produtos ficam no banco de dados (tabela `ImagemProduto`), então não se perdem.
- **O Mailtrap gratuito** tem cota mensal pequena de e-mails de teste e guarda poucas mensagens por caixa. É suficiente para uma demonstração.

## 1. Banco de dados — Neon

1. Crie uma conta em https://neon.tech e um projeto (região mais próxima: São Paulo, se houver; senão, US East).
2. Em **Connect**, desative **Connection pooling** e copie a connection string. Ela tem este formato:
   `postgresql://usuario:senha@ep-xxxx.sa-east-1.aws.neon.tech/neondb?sslmode=require`
3. Se a string tiver `&channel_binding=require` no final, apague esse trecho.

Guarde essa string: ela é o `DATABASE_URL`. As tabelas são criadas automaticamente pela API no primeiro deploy.

## 2. E-mails — Mailtrap Email Sandbox

1. Crie uma conta em https://mailtrap.io e abra **Email Testing → Sandboxes**.
2. Na caixa criada, abra **Integration → SMTP** e anote o usuário e a senha.

## 3. API — Render

1. Crie uma conta em https://render.com e conecte o GitHub.
2. **New → Web Service**, escolha o repositório e configure:
   - **Root Directory:** `backend`
   - **Language:** Docker
   - **Instance Type:** Free
   - **Health Check Path:** `/`
3. Em **Environment Variables**, cadastre:

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | string do Neon (passo 1) |
| `ADMIN_USER` | e-mail de login do painel |
| `ADMIN_PASS` | **senha forte** — o painel estará na internet |
| `CORS_ORIGINS` | por enquanto `http://localhost:5173` (ajustado no passo 5) |
| `PUBLIC_API_URL` | endereço do Render, ex.: `https://atelier-moda-api.onrender.com` |
| `TRUST_PROXY` | `1` |
| `SMTP_HOST` | `sandbox.smtp.mailtrap.io` |
| `SMTP_PORT` | `2525` |
| `SMTP_SECURE` | `false` |
| `SMTP_USER` / `SMTP_PASS` | usuário e senha do Mailtrap (passo 2) |
| `EMAIL_FROM` | `Atelier Moda <loja@ateliermoda.me>` |

Não cadastre `PORT`: o Render define sozinho.

4. Clique em **Deploy**. Nos logs devem aparecer `All migrations have been successfully applied` e `Servidor rodando`. Abra `https://SEU-SERVICO.onrender.com/api/produtos`: a resposta deve ser `[]`.

## 4. Loja — Vercel

1. Crie uma conta em https://vercel.com e importe o repositório (**Add New → Project**).
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Environment Variable:** `VITE_API_URL` = `https://SEU-SERVICO.onrender.com/api`
3. Clique em **Deploy** e anote o endereço gerado, ex.: `https://atelier-moda.vercel.app`.

O arquivo `frontend/vercel.json` faz endereços como `/admin` funcionarem ao abrir ou atualizar a página.

## 5. Liberar a loja na API

No Render, altere `CORS_ORIGINS` para o endereço do Vercel (sem barra no final), ex.: `https://atelier-moda.vercel.app`. Salve; o Render reinicia a API sozinho.

Neste ponto o sistema já funciona nos endereços `vercel.app` e `onrender.com`.

## 6. Domínio próprio (opcional)

Com o GitHub Student Developer Pack (https://education.github.com/pack) é possível registrar um domínio gratuito por 1 ano (por exemplo, `.me` pela Namecheap). Depois de registrar:

1. **Loja:** no Vercel, abra **Settings → Domains**, adicione `ateliermoda.me` e crie no DNS do registrador os registros que o Vercel mostrar.
2. **API:** no Render, abra **Settings → Custom Domains**, adicione `api.ateliermoda.me` e crie no DNS o registro `CNAME` indicado (apontando para `SEU-SERVICO.onrender.com`).
3. Aguarde os dois painéis mostrarem o domínio como verificado e com certificado HTTPS (de minutos a algumas horas).
4. Atualize as variáveis com os novos endereços:
   - Render: `PUBLIC_API_URL=https://api.ateliermoda.me` e `CORS_ORIGINS=https://ateliermoda.me`
   - Vercel: `VITE_API_URL=https://api.ateliermoda.me/api` e depois **Deployments → Redeploy**, porque a loja lê esse valor durante o build.

Imagens cadastradas antes da troca continuam usando o endereço `onrender.com`, que segue funcionando.

## Checklist antes da apresentação

- [ ] Abrir a loja alguns minutos antes, para a API acordar.
- [ ] Entrar no painel `/admin` e cadastrar os produtos com foto.
- [ ] Fazer uma compra completa e conferir os e-mails na caixa do Mailtrap.
- [ ] Deixar abertas as abas da loja, do painel e do Mailtrap.
