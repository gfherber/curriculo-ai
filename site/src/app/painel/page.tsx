import { cookies } from "next/headers";
import { COOKIE_ADMIN, sessaoValida } from "@/lib/admin";
import { MARCA, modoPagamento, reais } from "@/lib/config";
import { db } from "@/lib/db";
import { acaoConsultar, sair } from "./acoes";
import { Login } from "./Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel", robots: { index: false, follow: false } };

type Linha = {
  origem: string;
  visitantes: bigint;
  iniciados: bigint;
  contas: bigint;
  pix_gerados: bigint;
  pix_pagos: bigint;
  downloads: bigint;
  receita: bigint | null;
};

async function funil(dias: number) {
  const desde = new Date(Date.now() - dias * 86_400_000);
  const linhas = await db.$queryRaw<Linha[]>`
    WITH e AS (
      SELECT COALESCE("utmSource", '(direto)') AS origem, tipo, visitante FROM "Evento" WHERE "criadoEm" >= ${desde}
    ), r AS (
      SELECT COALESCE("utmSource", '(direto)') AS origem, SUM("valorPagoCentavos") AS receita
      FROM "Pedido" WHERE status = 'PAGO' AND "pagoEm" >= ${desde} AND modo <> 'demo' GROUP BY 1
    )
    SELECT e.origem,
      COUNT(DISTINCT e.visitante) FILTER (WHERE e.tipo = 'visita') AS visitantes,
      COUNT(*) FILTER (WHERE e.tipo = 'cv_iniciado') AS iniciados,
      COUNT(*) FILTER (WHERE e.tipo = 'conta_criada') AS contas,
      COUNT(*) FILTER (WHERE e.tipo = 'pix_gerado') AS pix_gerados,
      COUNT(*) FILTER (WHERE e.tipo = 'pix_pago') AS pix_pagos,
      COUNT(*) FILTER (WHERE e.tipo = 'download') AS downloads,
      MAX(r.receita) AS receita
    FROM e LEFT JOIN r ON r.origem = e.origem
    GROUP BY e.origem ORDER BY visitantes DESC`;
  const chaves = ["visitantes", "iniciados", "contas", "pix_gerados", "pix_pagos", "downloads", "receita"] as const;
  const total = Object.fromEntries(chaves.map((k) => [k, linhas.reduce((a, l) => a + Number(l[k] ?? 0), 0)])) as Record<(typeof chaves)[number], number>;
  return { linhas, total };
}

export default async function Painel({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const c = await cookies();
  if (!sessaoValida(c.get(COOKIE_ADMIN)?.value)) return <div className="container" style={{ maxWidth: 420 }}><Login /></div>;
  const dias = Number((await searchParams).dias) || 7;
  const { linhas, total } = await funil(dias);
  const pedidos = await db.pedido.findMany({ orderBy: { criadoEm: "desc" }, take: 60, include: { usuario: { select: { email: true } } } });
  const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "-");

  return (
    <div className="container container-largo pilha" style={{ paddingTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: "1.8rem", margin: 0 }}>Painel</h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="etiqueta">pagamento: {modoPagamento()}</span>
          {[1, 7, 30].map((d) => (
            <a key={d} href={`/painel?dias=${d}`} className="etiqueta" style={{ textDecoration: d === dias ? "underline" : "none" }}>{d}d</a>
          ))}
          <form action={sair}><button className="botao botao-sec botao-pequeno">Sair</button></form>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi"><b>{total.visitantes}</b><span>visitantes</span></div>
        <div className="kpi"><b>{total.iniciados}</b><span>currículos começados ({pct(total.iniciados, total.visitantes)})</span></div>
        <div className="kpi"><b>{total.contas}</b><span>contas criadas</span></div>
        <div className="kpi"><b>{total.pix_gerados}</b><span>Pix gerados</span></div>
        <div className="kpi"><b>{total.pix_pagos}</b><span>Pix pagos ({pct(total.pix_pagos, total.pix_gerados)})</span></div>
        <div className="kpi"><b>{total.downloads}</b><span>downloads</span></div>
        <div className="kpi"><b>{reais(total.receita)}</b><span>receita (sem demo)</span></div>
        <div className="kpi"><b>{pct(total.pix_pagos, total.visitantes)}</b><span>visita → pago</span></div>
      </div>

      <h2>Por origem (UTM)</h2>
      <div className="rolagem">
        <table className="tabela">
          <thead>
            <tr><th>Origem</th><th className="num">Visitantes</th><th className="num">Começados</th><th className="num">Contas</th><th className="num">Pix gerados</th><th className="num">Pagos</th><th className="num">Downloads</th><th className="num">Receita</th></tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.origem}>
                <td>{l.origem}</td>
                <td className="num">{String(l.visitantes)}</td><td className="num">{String(l.iniciados)}</td><td className="num">{String(l.contas)}</td>
                <td className="num">{String(l.pix_gerados)}</td><td className="num">{String(l.pix_pagos)}</td><td className="num">{String(l.downloads)}</td>
                <td className="num">{reais(Number(l.receita ?? 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Pix recentes</h2>
      <div className="rolagem">
        <table className="tabela">
          <thead><tr><th>Quando</th><th>Conta</th><th>Plano</th><th className="num">Valor</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>
            {pedidos.map((p) => (
              <tr key={p.id}>
                <td>{p.criadoEm.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}</td>
                <td>{p.usuario?.email ?? "(conta apagada)"}</td>
                <td>{MARCA.precos[p.tipo as "download" | "passe30"]?.titulo ?? p.tipo}<br /><small>{p.modo}{p.utmSource ? ` · ${p.utmSource}` : ""}</small></td>
                <td className="num">{reais(p.valorCentavos)}</td>
                <td><span className="etiqueta">{p.status}</span></td>
                <td>
                  {p.status === "AGUARDANDO" && p.modo !== "demo" && (
                    <form action={acaoConsultar}><input type="hidden" name="id" value={p.id} /><button className="etiqueta">consultar Pix</button></form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="suave" style={{ fontSize: "0.85rem" }}>Link pra divulgar com origem: {`https://${MARCA.dominio}/?utm_source=tiktok&utm_medium=video&utm_campaign=bio`}</p>
    </div>
  );
}
