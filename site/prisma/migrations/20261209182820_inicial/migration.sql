-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passeAte" TIMESTAMP(3),
    "ultimoAcesso" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodigoLogin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "usadoEm" TIMESTAMP(3),
    "ip" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodigoLogin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessao" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sessao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Curriculo" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "usuarioId" TEXT,
    "area" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "dados" JSONB NOT NULL,
    "ip" TEXT,
    "visitante" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmContent" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Curriculo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Documento" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "curriculoId" TEXT,
    "origem" TEXT NOT NULL,
    "pedidoId" TEXT,
    "area" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "dados" JSONB NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Documento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "valorCentavos" INTEGER NOT NULL,
    "usuarioId" TEXT,
    "curriculoId" TEXT,
    "foto" JSONB,
    "status" TEXT NOT NULL DEFAULT 'AGUARDANDO',
    "modo" TEXT NOT NULL,
    "mpOrderId" TEXT,
    "pixCopiaCola" TEXT,
    "pixQrBase64" TEXT,
    "pixTicketUrl" TEXT,
    "pixExpiraEm" TIMESTAMP(3),
    "pagoEm" TIMESTAMP(3),
    "valorPagoCentavos" INTEGER,
    "ultimaConsulta" TIMESTAMP(3),
    "visitante" TEXT,
    "ip" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmContent" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookRecebido" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "mpOrderId" TEXT,
    "acao" TEXT,
    "resultado" TEXT,
    "recebidoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookRecebido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evento" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "visitante" TEXT,
    "caminho" TEXT,
    "referencia" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "utmContent" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Evento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TentativaLogin" (
    "id" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "ok" BOOLEAN NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TentativaLogin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "Usuario_ultimoAcesso_idx" ON "Usuario"("ultimoAcesso");

-- CreateIndex
CREATE INDEX "CodigoLogin_email_criadoEm_idx" ON "CodigoLogin"("email", "criadoEm");

-- CreateIndex
CREATE INDEX "CodigoLogin_ip_criadoEm_idx" ON "CodigoLogin"("ip", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Sessao_tokenHash_key" ON "Sessao"("tokenHash");

-- CreateIndex
CREATE INDEX "Sessao_usuarioId_idx" ON "Sessao"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Curriculo_token_key" ON "Curriculo"("token");

-- CreateIndex
CREATE INDEX "Curriculo_usuarioId_idx" ON "Curriculo"("usuarioId");

-- CreateIndex
CREATE INDEX "Curriculo_usuarioId_atualizadoEm_idx" ON "Curriculo"("usuarioId", "atualizadoEm");

-- CreateIndex
CREATE INDEX "Curriculo_ip_criadoEm_idx" ON "Curriculo"("ip", "criadoEm");

-- CreateIndex
CREATE INDEX "Curriculo_atualizadoEm_idx" ON "Curriculo"("atualizadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Documento_pedidoId_key" ON "Documento"("pedidoId");

-- CreateIndex
CREATE INDEX "Documento_usuarioId_criadoEm_idx" ON "Documento"("usuarioId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_token_key" ON "Pedido"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_mpOrderId_key" ON "Pedido"("mpOrderId");

-- CreateIndex
CREATE INDEX "Pedido_status_criadoEm_idx" ON "Pedido"("status", "criadoEm");

-- CreateIndex
CREATE INDEX "Pedido_ip_criadoEm_idx" ON "Pedido"("ip", "criadoEm");

-- CreateIndex
CREATE INDEX "Pedido_usuarioId_idx" ON "Pedido"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookRecebido_requestId_key" ON "WebhookRecebido"("requestId");

-- CreateIndex
CREATE INDEX "Evento_tipo_criadoEm_idx" ON "Evento"("tipo", "criadoEm");

-- CreateIndex
CREATE INDEX "Evento_utmSource_criadoEm_idx" ON "Evento"("utmSource", "criadoEm");

-- CreateIndex
CREATE INDEX "TentativaLogin_ip_criadoEm_idx" ON "TentativaLogin"("ip", "criadoEm");

-- AddForeignKey
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Curriculo" ADD CONSTRAINT "Curriculo_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_curriculoId_fkey" FOREIGN KEY ("curriculoId") REFERENCES "Curriculo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_curriculoId_fkey" FOREIGN KEY ("curriculoId") REFERENCES "Curriculo"("id") ON DELETE SET NULL ON UPDATE CASCADE;
