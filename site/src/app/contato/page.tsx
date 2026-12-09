import { MARCA } from "@/lib/config";

export const metadata = { title: "Contato" };

export default function Contato() {
  return (
    <div className="container texto-legal" style={{ paddingTop: 20 }}>
      <h1>Contato</h1>
      <p>
        E-mail: <a href={`mailto:${MARCA.emailContato}`}>{MARCA.emailContato}</a>
        <br />
        Instagram: {MARCA.instagram} · TikTok: {MARCA.tiktok}
      </p>
      <p>Respondemos em até 2 dias úteis. Se for sobre um pagamento, manda o e-mail da tua conta.</p>
      <p><small>{MARCA.responsavel} · {MARCA.documento} · {MARCA.cidadeUf}</small></p>
    </div>
  );
}
