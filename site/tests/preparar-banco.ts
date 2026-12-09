import { execSync } from "node:child_process";

/** Aplica as migrações pendentes no banco de TESTE (não apaga nada). As tabelas são limpas pelos próprios testes. */
export default function () {
  const url = process.env.TEST_DATABASE_URL ?? "postgresql://postgres@localhost:5433/curriculo_test";
  if (!/test/.test(url)) throw new Error("TEST_DATABASE_URL precisa apontar para um banco de teste");
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" });
}
