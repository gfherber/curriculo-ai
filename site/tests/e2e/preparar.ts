import { execSync } from "node:child_process";
import { E2E_DATABASE_URL } from "../../playwright.config";

/** Banco só dos testes de navegador: aplica as migrações e zera tudo (inclusive os limites de tentativas). */
export default function () {
  if (!/e2e/.test(E2E_DATABASE_URL)) throw new Error("E2E_DATABASE_URL precisa apontar para um banco de teste");
  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL, DATABASE_URL_UNPOOLED: E2E_DATABASE_URL };
  execSync("npx prisma migrate deploy", { env, stdio: "pipe" });
  execSync(
    `psql "${E2E_DATABASE_URL}" -c 'TRUNCATE "Documento", "Pedido", "Curriculo", "Sessao", "CodigoLogin", "Usuario", "Evento", "WebhookRecebido", "TentativaLogin" CASCADE'`,
    { stdio: "pipe" },
  );
}
