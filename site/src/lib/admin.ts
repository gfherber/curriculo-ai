import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { segredoSessao, senhaAdmin } from "./config";

export const COOKIE_ADMIN = "cv_admin";
const DURACAO_MS = 12 * 60 * 60_000;
const MAX_FALHAS = 5;
const JANELA_MS = 15 * 60_000;
const MAX_FALHAS_GERAL = 30; // somando todos os IPs: trava ataque de senha vindo de muitos endereços

function assinar(texto: string, env = process.env) {
  return createHmac("sha256", segredoSessao(env)).update(texto).digest("base64url");
}

function iguais(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function criarSessao(agora = Date.now(), env = process.env) {
  const exp = agora + DURACAO_MS;
  return `${exp}.${assinar(`admin.${exp}`, env)}`;
}

export function sessaoValida(valor: string | undefined, agora = Date.now(), env = process.env) {
  if (!valor) return false;
  const [exp, assinatura] = valor.split(".");
  if (!exp || !assinatura || !/^\d+$/.test(exp) || Number(exp) < agora) return false;
  return iguais(assinatura, assinar(`admin.${exp}`, env));
}

export async function tentarLogin(senha: string, ip: string): Promise<"ok" | "errada" | "bloqueado"> {
  const falhas = await db.tentativaLogin.count({
    where: { ip, ok: false, criadoEm: { gt: new Date(Date.now() - JANELA_MS) } },
  });
  if (falhas >= MAX_FALHAS) return "bloqueado";
  const falhasGerais = await db.tentativaLogin.count({
    where: { ok: false, criadoEm: { gt: new Date(Date.now() - JANELA_MS) } },
  });
  if (falhasGerais >= MAX_FALHAS_GERAL) return "bloqueado";
  const ok = iguais(senha, senhaAdmin());
  await db.tentativaLogin.create({ data: { ip, ok } });
  return ok ? "ok" : "errada";
}
