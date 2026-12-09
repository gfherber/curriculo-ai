import { beforeEach, describe, expect, it } from "vitest";
import { limparBanco, pote } from "./ajuda";
import { db } from "@/lib/db";
import { COOKIE_RASCUNHOS, COOKIE_SESSAO, confirmarCodigo, lembrarRascunho, pedirCodigo, sair, usuarioAtual } from "@/lib/conta";
import { abrirCurriculo, criarCurriculo, salvarCurriculo } from "@/lib/curriculos";

const ctx = { ip: "1.1.1.1", visitante: "v1", utm: { source: "tiktok" } };

async function entrar(email: string) {
  const r = await pedirCodigo(email, ctx.ip);
  if (!r.ok || !r.codigoDemo) throw new Error("sem código");
  const c = await confirmarCodigo(email, r.codigoDemo, ctx);
  if (!c.ok) throw new Error(c.erro);
  return (await usuarioAtual())!;
}

beforeEach(limparBanco);

describe("entrar com código", () => {
  it("cria a conta, abre sessão e registra o evento", async () => {
    const u = await entrar("Ana@Exemplo.com ");
    expect(u.email).toBe("ana@exemplo.com");
    expect(pote.get(COOKIE_SESSAO)).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await db.evento.count({ where: { tipo: "conta_criada", utmSource: "tiktok" } })).toBe(1);
    // segunda vez: mesma conta, sem novo evento
    await sair();
    expect(await usuarioAtual()).toBeNull();
    await entrar("ana@exemplo.com");
    expect(await db.usuario.count()).toBe(1);
    expect(await db.evento.count({ where: { tipo: "conta_criada" } })).toBe(1);
  });

  it("guarda só o hash do código e da sessão", async () => {
    const r = await pedirCodigo("b@exemplo.com", ctx.ip);
    if (!r.ok) throw new Error();
    const c = await db.codigoLogin.findFirstOrThrow();
    expect(c.codigoHash).not.toContain(r.codigoDemo);
    await confirmarCodigo("b@exemplo.com", r.codigoDemo, ctx);
    const s = await db.sessao.findFirstOrThrow();
    expect(s.tokenHash).not.toBe(pote.get(COOKIE_SESSAO));
  });

  it("código errado conta tentativa e bloqueia depois de 5", async () => {
    const r = await pedirCodigo("c@exemplo.com", ctx.ip);
    if (!r.ok) throw new Error();
    const errado = r.codigoDemo === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect((await confirmarCodigo("c@exemplo.com", errado, ctx)).ok).toBe(false);
    const certo = await confirmarCodigo("c@exemplo.com", r.codigoDemo, ctx);
    expect(certo).toEqual({ ok: false, erro: expect.stringMatching(/Muitas tentativas/) });
  });

  it("código só vale uma vez, mesmo com dois envios ao mesmo tempo", async () => {
    const r = await pedirCodigo("d@exemplo.com", ctx.ip);
    if (!r.ok) throw new Error();
    const res = await Promise.all([confirmarCodigo("d@exemplo.com", r.codigoDemo, ctx), confirmarCodigo("d@exemplo.com", r.codigoDemo, ctx)]);
    expect(res.filter((x) => x.ok)).toHaveLength(1);
  });

  it("código vencido não entra", async () => {
    const r = await pedirCodigo("e@exemplo.com", ctx.ip);
    if (!r.ok) throw new Error();
    await db.codigoLogin.updateMany({ data: { expiraEm: new Date(Date.now() - 1000) } });
    expect((await confirmarCodigo("e@exemplo.com", r.codigoDemo, ctx)).ok).toBe(false);
  });

  it("limita 3 códigos por e-mail em 15 minutos", async () => {
    for (let i = 0; i < 3; i++) expect((await pedirCodigo("f@exemplo.com", `9.9.9.${i}`)).ok).toBe(true);
    expect((await pedirCodigo("f@exemplo.com", "9.9.9.9")).ok).toBe(false);
  });

  it("recusa e-mail inválido", async () => {
    expect((await pedirCodigo("nao-e-email", ctx.ip)).ok).toBe(false);
  });
});

describe("acesso ao currículo", () => {
  it("rascunho sem conta abre pelo link; ao entrar passa pra conta e só o dono abre", async () => {
    const cv = await criarCurriculo("vendas", null, ctx);
    if (!cv.ok) throw new Error();
    expect(await db.evento.count({ where: { tipo: "cv_iniciado" } })).toBe(1);
    expect((await abrirCurriculo(cv.token, null)).ok).toBe(true);
    await lembrarRascunho(cv.token);
    expect(pote.get(COOKIE_RASCUNHOS)).toContain(cv.token);

    const dono = await entrar("dono@exemplo.com");
    expect((await db.curriculo.findUniqueOrThrow({ where: { token: cv.token } })).usuarioId).toBe(dono.id);
    expect(pote.has(COOKIE_RASCUNHOS)).toBe(false);

    expect(await abrirCurriculo(cv.token, null)).toEqual({ ok: false, motivo: "entrar" });
    const outro = await db.usuario.create({ data: { email: "outro@exemplo.com" } });
    expect(await abrirCurriculo(cv.token, outro)).toEqual({ ok: false, motivo: "outro-dono" });
    expect((await salvarCurriculo(cv.token, outro, { dados: {}, modelo: "classico" })).ok).toBe(false);
    expect((await abrirCurriculo(cv.token, dono)).ok).toBe(true);
  });

  it("salva normalizando os dados e recusa modelo inexistente", async () => {
    const cv = await criarCurriculo("ti", null, ctx);
    if (!cv.ok) throw new Error();
    expect((await salvarCurriculo(cv.token, null, { dados: { nome: " Bia ", telefone: "1" }, modelo: "moderno" })).ok).toBe(true);
    const salvo = await db.curriculo.findUniqueOrThrow({ where: { token: cv.token } });
    expect(salvo.modelo).toBe("moderno");
    expect((salvo.dados as { nome: string; telefone: string }).nome).toBe("Bia");
    expect((salvo.dados as { telefone: string }).telefone).toBe("");
    expect((await salvarCurriculo(cv.token, null, { dados: {}, modelo: "xpto" })).ok).toBe(false);
  });

  it("link inválido ou inexistente", async () => {
    expect(await abrirCurriculo("../../etc/passwd", null)).toEqual({ ok: false, motivo: "inexistente" });
    expect(await abrirCurriculo("a".repeat(43), null)).toEqual({ ok: false, motivo: "inexistente" });
  });

  it("área inválida não cria", async () => {
    expect((await criarCurriculo("astronauta", null, ctx)).ok).toBe(false);
  });
});
