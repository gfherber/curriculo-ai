import { defineConfig } from "prisma/config";

// Carrega o .env local, se existir (Node 22+). Na hospedagem as variáveis já vêm do ambiente.
try {
  process.loadEnvFile();
} catch {}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migrações usam a conexão direta (sem pooler) quando DATABASE_URL_UNPOOLED existir, como o Neon recomenda.
  datasource: { url: process.env["DATABASE_URL_UNPOOLED"] ?? process.env["DATABASE_URL"] ?? "" },
});
