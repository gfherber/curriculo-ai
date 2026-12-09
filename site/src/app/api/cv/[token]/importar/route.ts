import { NextResponse } from "next/server";
import { usuarioAtual } from "@/lib/conta";
import { abrirCurriculo } from "@/lib/curriculos";
import { db } from "@/lib/db";
import { importarLinkedin, mesclar } from "@/lib/linkedin/importar";
import { mesmaOrigem } from "@/lib/origem";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

/** Recebe o PDF do LinkedIn, lê na memória, junta com o currículo e salva. O PDF não é guardado. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!mesmaOrigem(req)) return new NextResponse(null, { status: 403 });
  if (Number(req.headers.get("content-length") ?? 0) > 3.2 * 1024 * 1024) {
    return NextResponse.json({ erro: "Arquivo grande demais (máximo 3 MB)." }, { status: 413 });
  }
  const { token } = await params;
  const a = await abrirCurriculo(token, await usuarioAtual());
  if (!a.ok) return NextResponse.json({ erro: "Sem acesso" }, { status: 403 });

  let arquivo: File | null = null;
  try {
    const f = (await req.formData()).get("arquivo");
    arquivo = f instanceof File ? f : null;
  } catch {}
  if (!arquivo) return NextResponse.json({ erro: "Escolha o PDF." }, { status: 400 });

  const r = await importarLinkedin(new Uint8Array(await arquivo.arrayBuffer()));
  if (!r.ok) return NextResponse.json({ erro: r.erro }, { status: 422 });
  const dados = mesclar(a.dados, r.dados);
  await db.curriculo.update({ where: { id: a.cv.id }, data: { dados } });
  return NextResponse.json({
    dados,
    lidos: { experiencias: r.dados.experiencias.length, formacoes: r.dados.formacoes.length, competencias: r.dados.competencias.length },
  });
}
