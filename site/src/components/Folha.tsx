import type { CSSProperties } from "react";
import type { Documento } from "@/lib/curriculo/documento";

/**
 * Prévia em HTML do currículo. Usa a mesma estrutura (Documento) que gera o PDF,
 * com as medidas em pontos convertidas para a largura da tela.
 */
export function Folha({ doc, marca }: { doc: Documento; marca?: string }) {
  const m = doc.modelo;
  const estilo = {
    "--corpo": m.corpo,
    "--nome": m.nome_pt,
    "--respiro": m.respiro,
  } as CSSProperties;
  const cor = m.colorido ? doc.cor : "#111";
  const centro = m.cabecalho === "centro";
  return (
    <div className="folha-externa">
      <div className={`folha ${m.fonte === "serif" ? "serif" : ""} ${m.id}`} style={estilo} data-testid="folha">
        <div className={`f-cab ${centro ? "centro" : ""}`}>
          <div className="f-nome" style={{ color: m.colorido ? doc.cor : "#111" }}>{doc.nome}</div>
          {doc.cargo && <div className="f-cargo">{doc.cargo}</div>}
          {doc.contatos.length > 0 && <div className="f-contatos">{doc.contatos.join("  |  ")}</div>}
        </div>
        {doc.secoes.length === 0 && <p className="vazio" style={{ marginTop: "2em" }}>Preencha os campos e o currículo aparece aqui.</p>}
        {doc.secoes.map((s) => (
          <div key={s.id}>
            <div className={`f-titulo ${m.titulo}`} style={{ color: cor }}>{s.titulo}</div>
            {s.itens.map((it, i) =>
              it.tipo === "paragrafo" ? (
                <p key={i}>{it.texto}</p>
              ) : it.tipo === "lista" ? (
                <ul key={i}>{it.itens.map((t, j) => <li key={j}>{t}</li>)}</ul>
              ) : (
                <div key={i} className="f-entrada">
                  <div className="f-linha1">
                    <b>{it.entrada.titulo}</b>
                    {it.entrada.periodo && <span className="f-periodo">{it.entrada.periodo}</span>}
                  </div>
                  {it.entrada.subtitulo && <div className="f-sub">{it.entrada.subtitulo}</div>}
                  {it.entrada.linhas.length > 0 && <ul>{it.entrada.linhas.map((l, j) => <li key={j}>{l}</li>)}</ul>}
                </div>
              ),
            )}
          </div>
        ))}
        {marca && (
          <div className="marca-dagua" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => <span key={i}>{marca}</span>)}
          </div>
        )}
      </div>
    </div>
  );
}
