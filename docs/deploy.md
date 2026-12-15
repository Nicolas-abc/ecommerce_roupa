# Publicação gratuita (Vercel + Render + Neon + Brevo)

Este guia publica o Atelier Moda em serviços gratuitos para apresentação:

| Parte | Serviço | Endereço de exemplo |
| --- | --- | --- |
| Loja e painel | Vercel | `https://ateliermoda.me` |
| API | Render (Web Service, plano Free) | `https://api.ateliermoda.me` |
| Banco PostgreSQL | Neon (plano Free) | — |
| E-mails reais | Brevo (API HTTP, plano Free) | chegam na caixa do cliente |

Faça os passos na ordem: cada serviço precisa do endereço do anterior.

## Limitações do plano gratuito

- **A API "dorme"** após 15 minutos sem acesso. O primeiro acesso depois disso leva cerca de 1 minuto. **Abra a loja alguns minutos antes de apresentar.**
- **O Render grátis bloqueia as portas de e-mail 25, 465 e 587.** Por isso, em produção, o envio usa a **API HTTP do Brevo** (porta 443). O Mailpit funciona apenas no ambiente local com Docker.
- **O disco da API é temporário.** As imagens de produtos ficam no banco de dados (tabela `ImagemProduto`), então não se perdem.
- **O Brevo gratuito** envia até 300 e-mails por dia. Remetentes de Gmail/Hotmail sem domínio próprio podem cair no spam: confira a pasta de spam na demonstração.

## 1. Banco de dados — Neon

O projeto já está ligado ao Neon (`purple-dust-38314764`, branch `production`) pela Neon CLI (`neon init`), e as migrações já foram aplicadas. O vínculo fica no arquivo `.neon`, que não vai para o Git.

A connection string está no `.env` da raiz, na variável **`DATABASE_URL_UNPOOLED`** (conexão direta, sem pooler). É esse valor que vai no `DATABASE_URL` do Render: a API aplica as migrações ao iniciar, e migrações precisam da conexão direta. Não copie a connection string para o Git nem para mensagens.

Para configurar em outra máquina: instale a CLI (`npm i -g neon`), rode `neon login` e depois `neon init -y --agent claude-code --org-id org-rough-waterfall-36645436 --project-id purple-dust-38314764 --no-config`.

## 2. E-mails — Brevo

1. Crie uma conta gratuita em https://www.brevo.com.
2. Em **Senders, Domains & Dedicated IPs → Senders**, adicione o e-mail que vai aparecer como remetente (pode ser o seu Gmail) e confirme pelo link que o Brevo envia para ele.
3. Em **SMTP & API → API Keys**, gere uma chave (começa com `xkeysib-`). Ela aparece só uma vez: copie direto para o Render, sem colar em mensagens.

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
| `DATABASE_URL` | valor de `DATABASE_URL_UNPOOLED` do `.env` da raiz (passo 1), trocando `sslmode=require` por `sslmode=verify-full` |
| `ADMIN_USER` | e-mail de login do painel |
| `ADMIN_PASS` | **senha forte** — o painel estará na internet |
| `CORS_ORIGINS` | por enquanto `http://localhost:5173` (ajustado no passo 5) |
| `PUBLIC_API_URL` | endereço do Render, ex.: `https://atelier-moda-api.onrender.com` |
| `TRUST_PROXY` | `1` |
| `BREVO_API_KEY` | chave de API do Brevo (passo 2) |
| `EMAIL_FROM` | `Atelier Moda <seu-remetente-verificado@gmail.com>` |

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
- [ ] Fazer uma compra completa com o seu e-mail e conferir as mensagens (inclusive no spam).
- [ ] Deixar abertas as abas da loja, do painel e da sua caixa de e-mail.
