ALTER TABLE "Pedido"
ADD COLUMN "enviadoEm" TIMESTAMP(3),
ADD COLUMN "codigoRastreio" TEXT,
ADD COLUMN "expiraEm" TIMESTAMP(3),
ADD COLUMN "estoqueBaixado" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "estornadoEm" TIMESTAMP(3),
ADD COLUMN "valorEstornado" DECIMAL(10,2);

UPDATE "Pedido"
SET "estoqueBaixado" = true
WHERE "status" IN ('PAGO', 'ENTREGUE', 'TROCA_SOLICITADA');

UPDATE "Pedido"
SET "expiraEm" = "criadoEm" + INTERVAL '30 minutes'
WHERE "status" = 'PENDENTE_PAGAMENTO';

ALTER TABLE "Pedido"
ADD CONSTRAINT "Pedido_codigoRastreio_key" UNIQUE ("codigoRastreio");
CREATE INDEX "Pedido_status_expiraEm_idx" ON "Pedido"("status", "expiraEm");

ALTER TABLE "SolicitacaoTroca"
ADD COLUMN "itemPedidoId" INTEGER,
ADD COLUMN "quantidade" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "varianteDesejadaSku" TEXT,
ADD COLUMN "status" TEXT NOT NULL DEFAULT 'SOLICITADA',
ADD COLUMN "recebidoEm" TIMESTAMP(3),
ADD COLUMN "concluidaEm" TIMESTAMP(3),
ADD COLUMN "valorReembolsado" DECIMAL(10,2),
ADD COLUMN "valorVale" DECIMAL(10,2),
ADD COLUMN "codigoVale" TEXT;

UPDATE "SolicitacaoTroca"
SET "acaoDesejada" = 'ARREPENDIMENTO_REEMBOLSO'
WHERE "acaoDesejada" = 'REEMBOLSO';

UPDATE "Pedido" AS pedido
SET "status" = 'DEVOLUCAO_SOLICITADA'
WHERE pedido."status" = 'TROCA_SOLICITADA'
  AND EXISTS (
    SELECT 1
    FROM "SolicitacaoTroca" AS solicitacao
    WHERE solicitacao."pedidoId" = pedido."id"
      AND solicitacao."acaoDesejada" = 'ARREPENDIMENTO_REEMBOLSO'
  );

ALTER TABLE "SolicitacaoTroca"
ADD CONSTRAINT "SolicitacaoTroca_itemPedidoId_fkey"
FOREIGN KEY ("itemPedidoId") REFERENCES "ItemPedido"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "SolicitacaoTroca_status_criadoEm_idx" ON "SolicitacaoTroca"("status", "criadoEm");
