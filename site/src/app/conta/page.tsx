import Link from "next/link";
import { redirect } from "next/navigation";
import { acaoApagarConta, acaoSair } from "../acoes";
import { passeAtivo, usuarioAtual } from "@/lib/conta";
import { area } from "@/lib/curriculo/areas";
import { modelo } from "@/lib/curriculo/modelos";
import { lerDados } from "@/lib/curriculo/tipos";
import { tituloCurriculo } from "@/lib/curriculos";
import { db } from "@/lib/db";
import { MARCA } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Minha conta", robots: { index: false, follow: false } };

const data = (d: Date) => d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export default async function Conta({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const u = await usuarioAtual();
  if (!u) redirect("/entrar?volta=/conta");
  const q = await searchParams;
  const [cvs, docs] = await Promise.all([
    db.curriculo.findMany({ where: { usuarioId: u.id }, orderBy: { atualizadoEm: "desc" }, take: 30 }),
    db.documento.findMany({ where: { usuarioId: u.id }, orderBy: { criadoEm: "desc" }, take: 30 }),
  ]);
  return (
    <div className="container pilha" style={{ paddingTop: 20 }}>
      <h1>Minha conta</h1>
      <p className="suave" style={{ margin: 0 }}>{u.email}</p>
      {passeAtivo(u) ? (
        <p className="ok" style={{ margin: 0 }}>Plano de {MARCA.diasPasse} dias ativo até <b>{data(u.passeAte!)}</b>: downloads ilimitados.</p>
      ) : null}

      <h2 style={{ marginTop: 10 }}>Meus currículos</h2>
      {cvs.length === 0 && <p>Nenhum ainda. <Link href="/#areas">Começar um</Link>.</p>}
      {cvs.map((c) => (
        <div key={c.id} className="cartao" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <b>{tituloCurriculo(lerDados(c.dados))}</b>
            <br />
            <small>{area(c.area)?.nome} · modelo {modelo(c.modelo)?.nome} · editado em {data(c.atualizadoEm)}</small>
          </div>
          <Link href={`/cv/${c.token}`} className="botao botao-sec botao-pequeno">Editar</Link>
        </div>
      ))}
      <Link href="/#areas" className="botao botao-sec">+ Novo currículo</Link>

      <h2 style={{ marginTop: 10 }}>Meus downloads</h2>
      {docs.length === 0 && <p className="suave">Os PDFs que tu liberar aparecem aqui pra baixar de novo.</p>}
      {docs.map((d) => (
        <div key={d.id} className="cartao" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <b>{tituloCurriculo(lerDados(d.dados))}</b>
            <br />
            <small>{modelo(d.modelo)?.nome} · {data(d.criadoEm)}</small>
          </div>
          <Link href={`/documento/${d.id}`} className="botao botao-pequeno">Baixar</Link>
        </div>
      ))}

      <h2 style={{ marginTop: 20 }}>Privacidade</h2>
      <p className="suave" style={{ margin: 0 }}>
        Tua conta é apagada sozinha depois de {MARCA.diasRetencao} dias sem acesso. Tu também pode apagar agora: some tudo, currículos e downloads.
      </p>
      <form action={acaoSair}>
        <button className="botao botao-sec botao-largo">Sair</button>
      </form>
      <details>
        <summary>Apagar minha conta</summary>
        <form action={acaoApagarConta} className="pilha" style={{ marginTop: 10 }}>
          {q.erro === "confirmacao" && <p className="erro" style={{ margin: 0 }}>Digita APAGAR para confirmar.</p>}
          <div className="campo">
            <label htmlFor="confirmacao">Digita APAGAR para confirmar</label>
            <input id="confirmacao" name="confirmacao" autoComplete="off" />
          </div>
          <button className="botao botao-perigo">Apagar tudo agora</button>
        </form>
      </details>
    </div>
  );
}
