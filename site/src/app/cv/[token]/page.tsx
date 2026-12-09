import Link from "next/link";
import { redirect } from "next/navigation";
import { Editor } from "@/components/Editor";
import { usuarioAtual } from "@/lib/conta";
import { areaOuPadrao } from "@/lib/curriculo/areas";
import { abrirCurriculo } from "@/lib/curriculos";
import { MARCA } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Montar currículo", robots: { index: false, follow: false } };

export default async function PaginaCurriculo({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const u = await usuarioAtual();
  const a = await abrirCurriculo(token, u);
  if (!a.ok) {
    if (a.motivo === "entrar") redirect(`/entrar?volta=/cv/${token}`);
    return (
      <div className="container" style={{ paddingTop: 30 }}>
        <h1>Currículo não encontrado</h1>
        <p>O link pode estar errado, o currículo pode ser de outra conta ou ter sido apagado.</p>
        <Link href="/" className="botao">Começar um novo</Link>
      </div>
    );
  }
  return (
    <div className="container container-largo">
      <Editor
        token={token}
        area={areaOuPadrao(a.cv.area)}
        modelo={a.cv.modelo}
        dados={a.dados}
        marca={`PRÉVIA ${MARCA.nome}`}
        logado={!!u}
      />
    </div>
  );
}
