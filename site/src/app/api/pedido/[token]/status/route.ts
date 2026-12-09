import { NextResponse } from "next/server";
import { usuarioAtual } from "@/lib/conta";
import { consultarEAtualizar } from "@/lib/pagamento/processar";
import { destinoDoPedido, pedidoPorToken } from "@/lib/pedidos";

export const dynamic = "force-dynamic";
const INTERVALO_CONSULTA_MS = 8000;

/** A página do Pix pergunta aqui. Se o webhook não chegou, este endpoint consulta o Mercado Pago (no máximo a cada 8 s). */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const u = await usuarioAtual();
  let p = await pedidoPorToken(token);
  if (!p || !u || p.usuarioId !== u.id) return NextResponse.json({ status: "INEXISTENTE" }, { status: 404 });

  const podeConsultar = !p.ultimaConsulta || Date.now() - p.ultimaConsulta.getTime() > INTERVALO_CONSULTA_MS;
  if (p.status === "AGUARDANDO" && p.modo !== "demo" && podeConsultar) {
    try {
      await consultarEAtualizar(p.id);
      p = (await pedidoPorToken(token))!;
    } catch (err) {
      console.error("[status] falha ao consultar o Mercado Pago", err);
    }
  }
  const destino = p.status === "PAGO" ? await destinoDoPedido(p) : null;
  return NextResponse.json({ status: p.status, destino }, { headers: { "Cache-Control": "no-store" } });
}
