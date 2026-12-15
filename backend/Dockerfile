FROM node:22-alpine AS build

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
RUN npm ci

COPY . .

# O build roda "npm run generate" (cliente do Prisma) antes do tsc; a URL é fictícia, só para o generate.
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npm run build

FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache openssl

COPY --from=build /app/package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./prisma.config.ts

EXPOSE 3333

CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && npm start"]