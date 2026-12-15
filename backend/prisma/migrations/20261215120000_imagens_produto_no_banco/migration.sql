-- Imagens enviadas pelo painel passam a ser guardadas no banco,
-- para não se perderem em hospedagens com disco temporário.
CREATE TABLE "ImagemProduto" (
    "id" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "dados" BYTEA NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImagemProduto_pkey" PRIMARY KEY ("id")
);
