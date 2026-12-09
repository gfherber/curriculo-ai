import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { registrarEvento, type Utm } from "./analytics";
import { emailDemo, emProducao, segredoSessao } from "./config";
import { db } from "./db";
import { Prisma } from "@/generated/prisma/client";
import { enviarCodigo } from "./email";

/**
 * Conta sem senha: a pessoa digita o e-mail, recebe um código de 6 dígitos e digita no site.
 * - O código vale 10 minutos, aceita no máximo 5 tentativas e só fica no banco como hash.
 * - A sessão é um token aleatório no cookie; no banco fica só o SHA-256 dele.
 */

export const COOKIE_SESSAO = "cv_sessao";
export const COOKIE_RASCUNHOS = "cv_rasc";
const VALIDADE_CODIGO_MS = 10 * 60_000;
const MAX_TENTATIVAS = 5;
const DURACAO_SESSAO_DIAS = 30;

export const Email = z.string().trim().toLowerCase().max(120).pipe(z.email("Confira o e-mail"));

const sha256 = (t: string) => createHash("sha256").update(t).digest("hex");
const hashCodigo = (email: string, codigo: string) => createHmac("sha256", segredoSessao()).update(`${email}:${codigo}`).digest("hex");

function iguais(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export type PedidoCodigo = { ok: true; email: string; codigoDemo?: string } | { ok: false; erro: string };

export async function pedirCodigo(emailBruto: unknown, ip: string | null): Promise<PedidoCodigo> {
  const v = Email.safeParse(emailBruto);
  if (!v.success) return { ok: false, erro: "Confira o e-mail digitado." };
  const email = v.data;

  const quinzeMin = new Date(Date.now() - 15 * 60_000);
  const porEmail = await db.codigoLogin.count({ where: { email, criadoEm: { gt: quinzeMin } } });
  if (porEmail >= 3) return { ok: false, erro: "Já mandamos 3 códigos. Espere 15 minutos ou use o último que chegou." };
  if (ip) {
    const porIp = await db.codigoLogin.count({ where: { ip, criadoEm: { gt: new Date(Date.now() - 60 * 60_000) } } });
    if (porIp >= 10) return { ok: false, erro: "Muitas tentativas. Tente de novo em 1 hora." };
  }

  const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.codigoLogin.create({
    data: { email, codigoHash: hashCodigo(email, codigo), expiraEm: new Date(Date.now() + VALIDADE_CODIGO_MS), ip },
  });
  try {
    await enviarCodigo(email, codigo);
  } catch (err) {
    console.error("[conta] falha ao enviar o código", err);
    return { ok: false, erro: "Não consegui enviar o e-mail agora. Tente de novo em instantes." };
  }
  // Sem provedor de e-mail (só no computador / demonstração), o código aparece na tela.
  const demo = emailDemo() && !emProducao();
  return { ok: true, email, ...(demo ? { codigoDemo: codigo } : {}) };
}

export type ResultadoLogin = { ok: true; usuarioId: string; novo: boolean } | { ok: false; erro: string };

export async function confirmarCodigo(
  emailBruto: unknown,
  codigoBruto: unknown,
  ctx: { visitante: string | null; utm: Utm | null },
): Promise<ResultadoLogin> {
  const v = Email.safeParse(emailBruto);
  const codigo = String(codigoBruto ?? "").replace(/\D/g, "");
  if (!v.success || codigo.length !== 6) return { ok: false, erro: "Digite os 6 números do código." };
  const email = v.data;

  const c = await db.codigoLogin.findFirst({
    where: { email, usadoEm: null, expiraEm: { gt: new Date() } },
    orderBy: { criadoEm: "desc" },
  });
  if (!c) return { ok: false, erro: "Código vencido. Peça um novo." };
  if (c.tentativas >= MAX_TENTATIVAS) return { ok: false, erro: "Muitas tentativas erradas. Peça um novo código." };

  if (!iguais(c.codigoHash, hashCodigo(email, codigo))) {
    await db.codigoLogin.update({ where: { id: c.id }, data: { tentativas: { increment: 1 } } });
    return { ok: false, erro: "Código incorreto. Confira e tente de novo." };
  }
  // Uso único: só quem conseguir marcar como usado segue (protege contra dois envios ao mesmo tempo).
  const marcado = await db.codigoLogin.updateMany({ where: { id: c.id, usadoEm: null }, data: { usadoEm: new Date() } });
  if (marcado.count === 0) return { ok: false, erro: "Código já usado. Peça um novo." };

  const existente = await db.usuario.findUnique({ where: { email } });
  const usuario = existente
    ? await db.usuario.update({ where: { id: existente.id }, data: { ultimoAcesso: new Date() } })
    : await db.usuario.create({ data: { email } });
  if (!existente) await registrarEvento({ tipo: "conta_criada", visitante: ctx.visitante, utm: ctx.utm });

  await criarSessao(usuario.id);
  await assumirRascunhos(usuario.id);
  return { ok: true, usuarioId: usuario.id, novo: !existente };
}

async function criarSessao(usuarioId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiraEm = new Date(Date.now() + DURACAO_SESSAO_DIAS * 86_400_000);
  await db.sessao.create({ data: { tokenHash: sha256(token), usuarioId, expiraEm } });
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiraEm,
  });
}

/** Usuário logado (ou null). Atualiza o "último acesso" no máximo 1 vez por hora. */
export async function usuarioAtual() {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const s = await db.sessao.findUnique({ where: { tokenHash: sha256(token) }, include: { usuario: true } });
  if (!s || s.expiraEm < new Date()) return null;
  if (Date.now() - s.usuario.ultimoAcesso.getTime() > 60 * 60_000) {
    await db.usuario.update({ where: { id: s.usuarioId }, data: { ultimoAcesso: new Date() } }).catch(() => {});
  }
  return s.usuario;
}

export async function sair() {
  const c = await cookies();
  const token = c.get(COOKIE_SESSAO)?.value;
  if (token) await db.sessao.deleteMany({ where: { tokenHash: sha256(token) } });
  c.delete(COOKIE_SESSAO);
}

export function passeAtivo(u: { passeAte: Date | null } | null, agora = new Date()) {
  return !!u?.passeAte && u.passeAte > agora;
}

/* ---------- Rascunhos feitos antes de ter conta ---------- */

export async function lerRascunhos(): Promise<string[]> {
  const v = (await cookies()).get(COOKIE_RASCUNHOS)?.value ?? "";
  return v.split(".").filter((t) => /^[A-Za-z0-9_-]{43}$/.test(t));
}

export async function lembrarRascunho(token: string) {
  const atuais = (await lerRascunhos()).filter((t) => t !== token);
  (await cookies()).set(COOKIE_RASCUNHOS, [token, ...atuais].slice(0, 5).join("."), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 90 * 86_400,
  });
}

/** Ao entrar, os rascunhos sem dono feitos neste aparelho passam para a conta. */
async function assumirRascunhos(usuarioId: string) {
  const tokens = await lerRascunhos();
  if (tokens.length) await db.curriculo.updateMany({ where: { token: { in: tokens }, usuarioId: null }, data: { usuarioId } });
  (await cookies()).delete(COOKIE_RASCUNHOS);
}

/* ---------- LGPD: apagar dados ---------- */

/**
 * Apaga a conta e tudo dela (currículos, downloads, sessões).
 * Os pedidos pagos ficam só como registro financeiro: sem vínculo, sem a cópia do currículo, sem IP.
 */
export async function apagarUsuarios(ids: string[]) {
  if (!ids.length) return 0;
  await db.pedido.updateMany({
    where: { usuarioId: { in: ids } },
    data: { foto: Prisma.DbNull, ip: null, visitante: null },
  });
  const r = await db.usuario.deleteMany({ where: { id: { in: ids } } });
  return r.count;
}
