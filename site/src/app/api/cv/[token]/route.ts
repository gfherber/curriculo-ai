import { NextResponse } from "next/server";
import { usuarioAtual } from "@/lib/conta";
import { salvarCurriculo } from "@/lib/curriculos";
import { mesmaOrigem } from "@/lib/origem";

export const dynamic = "force-dynamic";

/** Salvamento automático do editor */
export async function PUT(req: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!mesmaOrigem(req)) return new NextResponse(null, { status: 403 });
  const tamanho = Number(req.headers.get("content-length") ?? 0);
  if (tamanho > 100_000) return NextResponse.json({ erro: "Grande demais" }, { status: 413 });
  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "JSON inválido" }, { status: 400 });
  }
  const { token } = await params;
  const r = await salvarCurriculo(token, await usuarioAtual(), corpo);
  if (!r.ok) return NextResponse.json({ erro: r.erro }, { status: r.status });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
