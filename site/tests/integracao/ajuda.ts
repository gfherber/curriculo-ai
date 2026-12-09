import { vi } from "vitest";
import { db } from "@/lib/db";

/** Pote de cookies falso: as funções de conta usam cookies() do Next, que só existe numa requisição. */
export const pote = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (pote.has(n) ? { name: n, value: pote.get(n)! } : undefined),
    set: (n: string, v: string) => void pote.set(n, v),
    delete: (n: string | { name: string }) => void pote.delete(typeof n === "string" ? n : n.name),
  }),
  headers: async () => new Headers(),
}));

export async function limparBanco() {
  await db.$executeRawUnsafe(
    'TRUNCATE "Documento", "Pedido", "Curriculo", "Sessao", "CodigoLogin", "Usuario", "Evento", "WebhookRecebido", "TentativaLogin" CASCADE',
  );
  pote.clear();
}
