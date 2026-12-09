import Link from "next/link";
import { redirect } from "next/navigation";
import { acaoBaixarComPasse, acaoComprar } from "../../acoes";
import { passeAtivo, usuarioAtual } from "@/lib/conta";
import { abrirCurriculo } from "@/lib/curriculos";
import { MARCA, reais } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Baixar PDF", robots: { index: false, follow: false } };

export default async function Baixar({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ erro?: string }> }) {
  const { token } = await params;
  const { erro } = await searchParams;
  const u = await usuarioAtual();
  if (!u) redirect(`/entrar?volta=/baixar/${token}`);
  const a = await abrirCurriculo(token, u);
  if (!a.ok) redirect("/conta");
  const { download, passe30 } = MARCA.precos;

  return (
    <div className="container pilha" style={{ paddingTop: 20 }}>
      <Link href={`/cv/${token}`} className="botao-texto">← Voltar e editar</Link>
      <h1>Baixar o PDF</h1>
      {erro && <p className="erro">{erro}</p>}
      {passeAtivo(u) ? (
        <form action={acaoBaixarComPasse} className="cartao pilha">
          <input type="hidden" name="token" value={token} />
          <p className="ok" style={{ margin: 0 }}>
            Teu plano de {MARCA.diasPasse} dias está ativo até {u.passeAte!.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.
          </p>
          <button className="botao botao-verde botao-largo" data-testid="baixar-passe">Gerar PDF agora</button>
        </form>
      ) : (
        <>
          <p className="suave" style={{ margin: 0 }}>Pagamento único no Pix. Sem assinatura.</p>
          <form action={acaoComprar} className="cartao pilha">
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="tipo" value="download" />
            <div>
              <b style={{ fontSize: "1.1rem" }}>{download.titulo}: {reais(download.centavos)}</b>
              <p className="suave" style={{ margin: 0 }}>{download.resumo} Se precisar, baixa de novo a mesma versão pela tua conta.</p>
            </div>
            <button className="botao botao-largo" data-testid="comprar-download">Pagar {reais(download.centavos)} no Pix</button>
          </form>
          <form action={acaoComprar} className="cartao pilha" style={{ borderColor: "var(--azul)" }}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="tipo" value="passe30" />
            <div>
              <span className="etiqueta">melhor pra quem vai mandar pra várias vagas</span>
              <br />
              <b style={{ fontSize: "1.1rem" }}>{passe30.titulo}: {reais(passe30.centavos)}</b>
              <p className="suave" style={{ margin: 0 }}>{passe30.resumo} Ajusta o currículo pra cada vaga e baixa de novo.</p>
            </div>
            <button className="botao botao-largo" data-testid="comprar-passe">Pagar {reais(passe30.centavos)} no Pix</button>
          </form>
          <small className="suave">
            Antes de pagar, confere a prévia: o PDF sai igual, sem a marca d&apos;água. Veja a <Link href="/reembolso">política de reembolso</Link>.
          </small>
        </>
      )}
    </div>
  );
}
