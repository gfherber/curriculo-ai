import { z } from "zod";
import { registrarEvento, type Utm } from "./analytics";
import { area } from "./curriculo/areas";
import { modelo } from "./curriculo/modelos";
import { curriculoVazio, DadosCurriculo, lerDados } from "./curriculo/tipos";
import { db } from "./db";
import { novoToken, tokenValido } from "./token";

type Ctx = { ip: string | null; visitante: string | null; utm: Utm | null };
type Usuario = { id: string; email: string } | null;

const LIMITE_POR_IP = 15; // currículos novos por hora, por IP

export async function criarCurriculo(areaId: string, usuario: Usuario, ctx: Ctx) {
  const a = area(areaId);
  if (!a) return { ok: false as const, erro: "Área inválida" };
  if (ctx.ip) {
    const n = await db.curriculo.count({ where: { ip: ctx.ip, criadoEm: { gt: new Date(Date.now() - 60 * 60_000) } } });
    if (n >= LIMITE_POR_IP) return { ok: false as const, erro: "Muitos currículos criados agora. Tente de novo mais tarde." };
  }
  const dados = curriculoVazio();
  if (usuario) dados.email = usuario.email;
  const cv = await db.curriculo.create({
    data: {
      token: novoToken(),
      usuarioId: usuario?.id ?? null,
      area: a.id,
      modelo: a.modelos[0],
      dados,
      ip: ctx.ip,
      visitante: ctx.visitante,
      utmSource: ctx.utm?.source ?? null,
      utmMedium: ctx.utm?.medium ?? null,
      utmCampaign: ctx.utm?.campaign ?? null,
      utmContent: ctx.utm?.content ?? null,
    },
  });
  await registrarEvento({ tipo: "cv_iniciado", visitante: ctx.visitante, utm: ctx.utm, caminho: a.id });
  return { ok: true as const, token: cv.token };
}

export type Acesso =
  | { ok: true; cv: NonNullable<Awaited<ReturnType<typeof buscar>>>; dados: DadosCurriculo }
  | { ok: false; motivo: "inexistente" | "entrar" | "outro-dono" };

function buscar(token: string) {
  return db.curriculo.findUnique({ where: { token } });
}

/**
 * Quem pode abrir:
 * - currículo sem dono: quem tem o link secreto;
 * - currículo com dono: só o dono logado.
 */
export async function abrirCurriculo(token: string, usuario: Usuario): Promise<Acesso> {
  if (!tokenValido(token)) return { ok: false, motivo: "inexistente" };
  const cv = await buscar(token);
  if (!cv) return { ok: false, motivo: "inexistente" };
  if (cv.usuarioId) {
    if (!usuario) return { ok: false, motivo: "entrar" };
    if (usuario.id !== cv.usuarioId) return { ok: false, motivo: "outro-dono" };
  }
  return { ok: true, cv, dados: lerDados(cv.dados) };
}

export const Salvamento = z.object({
  dados: DadosCurriculo,
  modelo: z.string().refine((m) => !!modelo(m), "Modelo inválido"),
});

export async function salvarCurriculo(token: string, usuario: Usuario, corpo: unknown) {
  const a = await abrirCurriculo(token, usuario);
  if (!a.ok) return { ok: false as const, status: a.motivo === "inexistente" ? 404 : 403, erro: "Sem acesso" };
  const v = Salvamento.safeParse(corpo);
  if (!v.success) {
    const i = v.error.issues[0];
    return { ok: false as const, status: 400, erro: `${i?.path.join(".")}: ${i?.message}` };
  }
  await db.curriculo.update({ where: { id: a.cv.id }, data: { dados: v.data.dados, modelo: v.data.modelo } });
  return { ok: true as const };
}

/** Nome para listas e para o nome do arquivo */
export function tituloCurriculo(d: DadosCurriculo) {
  return [d.nome, d.cargo].filter(Boolean).join(" · ") || "Currículo sem nome";
}

export function nomeArquivo(d: DadosCurriculo) {
  const base = (d.nome || "curriculo")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `Curriculo-${base || "sem-nome"}.pdf`;
}
