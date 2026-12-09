import Link from "next/link";
import { redirect } from "next/navigation";
import { EsperaPix } from "@/components/EsperaPix";
import { usuarioAtual } from "@/lib/conta";
import { destinoDoPedido, pedidoPorToken } from "@/lib/pedidos";
import { MARCA, reais } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pagar com Pix", robots: { index: false, follow: false } };

export default async function Pagar({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const u = await usuarioAtual();
  if (!u) redirect(`/entrar?volta=/pagar/${token}`);
  const p = await pedidoPorToken(token);
  if (!p || p.usuarioId !== u.id) redirect("/conta");
  if (p.status === "PAGO") redirect(await destinoDoPedido(p));
  const titulo = MARCA.precos[p.tipo as "download" | "passe30"]?.titulo ?? p.tipo;

  if (p.status === "EXPIRADO" || (p.pixExpiraEm && p.pixExpiraEm < new Date())) {
    return (
      <div className="container pilha" style={{ paddingTop: 20 }}>
        <h1>Este Pix venceu</h1>
        <p>Nenhum valor foi cobrado. Gera um novo pra continuar.</p>
        <Link href="/conta" className="botao">Voltar pra minha conta</Link>
      </div>
    );
  }
  return (
    <div className="container pilha" style={{ paddingTop: 20 }}>
      <h1>Pagar com Pix</h1>
      <div className="cartao pilha" style={{ textAlign: "center" }}>
        <div>
          <span className="suave">{titulo}</span>
          <div style={{ fontSize: "2rem", fontWeight: 800 }}>{reais(p.valorCentavos)}</div>
        </div>
        {p.pixQrBase64 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="qr" src={`data:image/png;base64,${p.pixQrBase64}`} alt="QR Code do Pix" />
        )}
        <p style={{ margin: 0 }}>Copia o código, abre o app do teu banco e escolhe <b>Pix copia e cola</b>.</p>
        <EsperaPix
          token={p.token}
          copiaCola={p.pixCopiaCola ?? ""}
          demo={p.modo === "demo"}
          expiraEm={p.pixExpiraEm?.toISOString() ?? null}
        />
      </div>
      <small className="suave">Pode fechar esta página: quando o pagamento cair, o PDF aparece em Minha conta.</small>
    </div>
  );
}
