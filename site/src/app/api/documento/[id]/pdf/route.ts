import { NextResponse } from "next/server";
import { registrarEvento } from "@/lib/analytics";
import { usuarioAtual } from "@/lib/conta";
import { nomeArquivo } from "@/lib/curriculos";
import { lerDados } from "@/lib/curriculo/tipos";
import { documentoDoUsuario, pdfDoDocumento } from "@/lib/documentos";
import { contexto } from "@/lib/requisicao";

export const dynamic = "force-dynamic";

/** PDF sem marca d'água. Só o dono, logado, baixa. ?abrir=1 abre no navegador em vez de baixar. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await usuarioAtual();
  if (!u) return NextResponse.redirect(new URL("/entrar", req.url));
  const { id } = await params;
  const d = await documentoDoUsuario(id, u.id);
  if (!d) return new NextResponse("Não encontrado", { status: 404 });
  const pdf = await pdfDoDocumento(d);
  const abrir = new URL(req.url).searchParams.get("abrir") === "1";
  const ctx = await contexto();
  await registrarEvento({ tipo: "download", referencia: d.origem, visitante: ctx.visitante, utm: ctx.utm });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${abrir ? "inline" : "attachment"}; filename="${nomeArquivo(lerDados(d.dados))}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
