import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { limpar } from "@/lib/limpeza";
import { consultarEAtualizar } from "@/lib/pagamento/processar";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function autorizado(req: Request) {
  const esperado = process.env.CRON_SECRET;
  const veio = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!esperado || veio.length !== esperado.length) return false;
  return timingSafeEqual(Buffer.from(veio), Buffer.from(esperado));
}

/**
 * Chamado por um agendador (a cada hora, por exemplo):
 * 1. Conciliação: confere no Mercado Pago os Pix pendentes, caso o webhook tenha falhado.
 * 2. Limpeza LGPD (90 dias).
 */
export async function GET(req: Request) {
  if (!autorizado(req)) return new NextResponse(null, { status: 401 });
  const pendentes = await db.pedido.findMany({
    where: { status: "AGUARDANDO", modo: { not: "demo" }, mpOrderId: { not: null }, criadoEm: { gt: new Date(Date.now() - 25 * 3_600_000) } },
    take: 50,
    orderBy: { criadoEm: "desc" },
  });
  const resultados: Record<string, number> = {};
  for (const p of pendentes) {
    try {
      const r = await consultarEAtualizar(p.id);
      resultados[r] = (resultados[r] ?? 0) + 1;
    } catch {
      resultados.erro = (resultados.erro ?? 0) + 1;
    }
  }
  await db.pedido.updateMany({
    where: { status: "AGUARDANDO", modo: "demo", criadoEm: { lt: new Date(Date.now() - 2 * 3_600_000) } },
    data: { status: "EXPIRADO" },
  });
  const apagados = await limpar();
  return NextResponse.json({ verificados: pendentes.length, resultados, apagados });
}
