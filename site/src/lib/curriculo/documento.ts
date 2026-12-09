import { areaOuPadrao, NOMES_SECOES, type SecaoId } from "./areas";
import { modeloOuPadrao, type Modelo } from "./modelos";
import { NIVEIS, SITUACOES, type DadosCurriculo } from "./tipos";

/**
 * Transforma os dados em uma lista de blocos já na ordem e no texto final.
 * O preview (HTML) e o PDF desenham a partir DESTA mesma estrutura, então nunca divergem no conteúdo.
 */

export type Entrada = { titulo: string; subtitulo: string; periodo: string; linhas: string[] };
export type Item = { tipo: "paragrafo"; texto: string } | { tipo: "entrada"; entrada: Entrada } | { tipo: "lista"; itens: string[] };
export type Secao = { id: SecaoId; titulo: string; itens: Item[] };
export type Documento = {
  modelo: Modelo;
  cor: string;
  nome: string;
  cargo: string;
  contatos: string[];
  secoes: Secao[];
};

const TRACO = "–";

function periodo(inicio: string, fim: string, atual: boolean) {
  const f = atual ? "atual" : fim;
  if (inicio && f) return `${inicio} ${TRACO} ${f}`;
  return inicio || f;
}

/** Quebra a descrição em linhas e tira marcadores que a pessoa digitou ("-", "•", "*"). */
export function linhas(t: string) {
  return t
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*·–]\s*/, "").trim())
    .filter(Boolean);
}

function secao(id: SecaoId, d: DadosCurriculo): Item[] {
  switch (id) {
    case "resumo":
      return d.resumo ? [{ tipo: "paragrafo", texto: d.resumo.replace(/\s*\n\s*/g, " ") }] : [];
    case "experiencias":
      return d.experiencias
        .filter((e) => e.cargo || e.empresa)
        .map((e) => ({
          tipo: "entrada",
          entrada: {
            titulo: e.cargo || e.empresa,
            subtitulo: [e.cargo ? e.empresa : "", e.cidade].filter(Boolean).join(", "),
            periodo: periodo(e.inicio, e.fim, e.atual),
            linhas: linhas(e.descricao),
          },
        }));
    case "formacoes":
      return d.formacoes
        .filter((f) => f.curso || f.instituicao)
        .map((f) => {
          let p = periodo(f.inicio, f.fim, false);
          if (f.situacao === "cursando") p = f.fim ? `Cursando, previsão ${f.fim}` : "Cursando";
          else if (f.situacao === "trancado") p = "Trancado";
          return {
            tipo: "entrada",
            entrada: { titulo: f.curso || f.instituicao, subtitulo: f.curso ? f.instituicao : "", periodo: p, linhas: [] },
          };
        });
    case "cursos": {
      const itens = d.cursos
        .filter((c) => c.nome)
        .map((c) => {
          const extra = [c.instituicao, c.ano].filter(Boolean).join(", ");
          return `${c.nome}${extra ? ` ${TRACO} ${extra}` : ""}${c.horas ? ` (${c.horas} h)` : ""}`;
        });
      return itens.length ? [{ tipo: "lista", itens }] : [];
    }
    case "competencias":
      return d.competencias.length ? [{ tipo: "paragrafo", texto: d.competencias.join(" • ") }] : [];
    case "idiomas": {
      const itens = d.idiomas.filter((i) => i.idioma).map((i) => `${i.idioma} (${NIVEIS[i.nivel]})`);
      return itens.length ? [{ tipo: "paragrafo", texto: itens.join(" • ") }] : [];
    }
    case "atividades":
      return d.atividades
        .filter((a) => a.titulo)
        .map((a) => ({ tipo: "entrada", entrada: { titulo: a.titulo, subtitulo: "", periodo: "", linhas: linhas(a.descricao) } }));
  }
}

export function montarDocumento(d: DadosCurriculo, areaId: string, modeloId: string): Documento {
  const a = areaOuPadrao(areaId);
  const m = modeloOuPadrao(modeloId);
  const contatos = [d.cidade, d.telefone, d.email, d.linkedin, a.pedeRegistro || d.registro ? d.registro : ""].filter(Boolean);
  return {
    modelo: m,
    cor: m.colorido ? a.cor : "#111111",
    nome: d.nome || "Seu nome",
    cargo: d.cargo,
    contatos,
    secoes: a.ordem
      .map((id) => ({ id, titulo: id === "resumo" && a.id === "primeiro-emprego" ? "Objetivo" : NOMES_SECOES[id], itens: secao(id, d) }))
      .filter((s) => s.itens.length > 0),
  };
}

/** Rótulo da situação, exportado para o formulário */
export { SITUACOES };
