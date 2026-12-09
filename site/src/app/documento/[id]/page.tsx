import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/conta";
import { documentoDoUsuario } from "@/lib/documentos";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Teu PDF", robots: { index: false, follow: false } };

/** Navegadores de dentro dos apps (Instagram, TikTok, Facebook) às vezes não baixam arquivos. */
function navegadorDeApp(ua: string) {
  return /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|BytedanceWebview|Line\//i.test(ua);
}

export default async function Documento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await usuarioAtual();
  if (!u) redirect(`/entrar?volta=/documento/${id}`);
  const d = await documentoDoUsuario(id, u.id);
  if (!d) redirect("/conta");
  const cv = d.curriculoId ? await db.curriculo.findUnique({ where: { id: d.curriculoId }, select: { token: true } }) : null;
  const deApp = navegadorDeApp((await headers()).get("user-agent") ?? "");
  const url = `/api/documento/${d.id}/pdf`;

  return (
    <div className="container pilha" style={{ paddingTop: 20 }}>
      <h1>Teu currículo está pronto 🎉</h1>
      {deApp && (
        <p className="aviso" style={{ margin: 0 }}>
          Tu está no navegador do app. Se o download não começar, toca nos <b>três pontinhos</b> no canto da tela e escolhe{" "}
          <b>Abrir no navegador</b>. Teu PDF também fica salvo em <b>Minha conta</b>.
        </p>
      )}
      <a href={url} className="botao botao-verde botao-largo" data-testid="baixar-pdf" download>
        Baixar PDF
      </a>
      <a href={`${url}?abrir=1`} className="botao botao-sec botao-largo" target="_blank" rel="noopener">
        Abrir PDF
      </a>
      <div className="cartao">
        <b>Antes de mandar:</b>
        <ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>
          <li>Salva o arquivo com teu nome (já vai assim).</li>
          <li>Ajusta o cargo e as competências pra cada vaga: os sistemas procuram as palavras do anúncio.</li>
          <li>Manda em PDF, não em foto ou print.</li>
        </ul>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {cv && <Link href={`/cv/${cv.token}`} className="botao botao-sec">Editar currículo</Link>}
        <Link href="/conta" className="botao botao-sec">Minha conta</Link>
      </div>
    </div>
  );
}
