import { NextResponse } from "next/server";
import { emProducao, modoPagamento } from "@/lib/config";
import { usuarioAtual } from "@/lib/conta";
import { mesmaOrigem } from "@/lib/origem";
import { marcarPago } from "@/lib/pagamento/processar";
import { destinoDoPedido, pedidoPorToken } from "@/lib/pedidos";

/** Só existe no modo demo. Fora dele (ou em produção) responde 404. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  if (emProducao() || modoPagamento() !== "demo") return new NextResponse(null, { status: 404 });
  if (!mesmaOrigem(req)) return new NextResponse(null, { status: 403 });
  const { token } = await params;
  const u = await usuarioAtual();
  const p = await pedidoPorToken(token);
  if (!p || p.modo !== "demo" || !u || p.usuarioId !== u.id) return new NextResponse(null, { status: 404 });
  const r = await marcarPago(p.id, p.valorCentavos);
  return NextResponse.json({ resultado: r, destino: await destinoDoPedido(p) });
}
