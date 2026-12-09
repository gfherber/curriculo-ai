import { getDocumentProxy } from "unpdf";
import { curriculoVazio, DadosCurriculo, type Experiencia, type Formacao } from "../curriculo/tipos";

/**
 * Lê o PDF que o próprio LinkedIn gera ("Mais" > "Salvar como PDF" no perfil) e preenche o currículo.
 * O arquivo é lido na memória e descartado: nada do PDF é guardado.
 *
 * Como o PDF do LinkedIn é montado:
 * - coluna da esquerda (cinza): Contato, Principais competências, Idiomas, Certificações...
 * - coluna da direita: nome (maior fonte), título, local, Resumo, Experiência, Formação acadêmica.
 * A leitura é por heurística (posição e tamanho da letra), então a pessoa sempre revisa depois.
 */

export type Linha = { pagina: number; x: number; y: number; tam: number; texto: string };

const RODAPE = /^(page|página)\s+\d+\s+(of|de)\s+\d+$/i;

export async function linhasDoPdf(bytes: Uint8Array): Promise<{ esquerda: Linha[]; direita: Linha[] }> {
  const pdf = await getDocumentProxy(bytes);
  const esquerda: Linha[] = [];
  const direita: Linha[] = [];
  const paginas = Math.min(pdf.numPages, 8);
  for (let n = 1; n <= paginas; n++) {
    const pagina = await pdf.getPage(n);
    const largura = pagina.getViewport({ scale: 1 }).width;
    const conteudo = await pagina.getTextContent();
    type It = { str: string; transform: number[]; height: number };
    const itens = (conteudo.items as It[]).filter((i) => typeof i.str === "string" && i.str.trim());
    // agrupa por coluna e por altura (mesma linha)
    const grupos = new Map<string, { col: "e" | "d"; x: number; y: number; tam: number; partes: { x: number; s: string }[] }>();
    for (const i of itens) {
      const x = i.transform[4];
      const y = i.transform[5];
      const tam = Math.round((i.height || Math.abs(i.transform[3])) * 10) / 10;
      const col = x < largura * 0.33 ? "e" : "d";
      const chave = `${col}:${Math.round(y / 2)}`;
      const g = grupos.get(chave) ?? { col, x, y, tam, partes: [] };
      g.partes.push({ x, s: i.str });
      g.x = Math.min(g.x, x);
      g.tam = Math.max(g.tam, tam);
      grupos.set(chave, g);
    }
    const ordenadas = [...grupos.values()].sort((a, b) => b.y - a.y);
    for (const g of ordenadas) {
      const texto = g.partes
        .sort((a, b) => a.x - b.x)
        .map((p) => p.s)
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      if (!texto || RODAPE.test(texto)) continue;
      (g.col === "e" ? esquerda : direita).push({ pagina: n, x: g.x, y: g.y, tam: g.tam, texto });
    }
  }
  return { esquerda, direita };
}

/* ---------- datas ---------- */

const MESES: Record<string, number> = {
  janeiro: 1, jan: 1, january: 1,
  fevereiro: 2, fev: 2, february: 2, feb: 2,
  março: 3, marco: 3, mar: 3, march: 3,
  abril: 4, abr: 4, april: 4, apr: 4,
  maio: 5, mai: 5, may: 5,
  junho: 6, jun: 6, june: 6,
  julho: 7, jul: 7, july: 7,
  agosto: 8, ago: 8, august: 8, aug: 8,
  setembro: 9, set: 9, september: 9, sep: 9, sept: 9,
  outubro: 10, out: 10, october: 10, oct: 10,
  novembro: 11, nov: 11, november: 11,
  dezembro: 12, dez: 12, december: 12, dec: 12,
};
const ATUAL = /^(present|presente|o momento|atual|momento|current|hoje)$/i;

/** "janeiro de 2020" | "January 2020" | "jan 2020" | "2020" -> "01/2020" | "2020" */
export function lerData(t: string): string | null {
  const s = t.trim().toLowerCase().replace(/\.$/, "");
  const ano = s.match(/^(\d{4})$/);
  if (ano) return ano[1];
  const m = s.match(/^([a-zçã]+)\.?\s+(de\s+)?(\d{4})$/);
  if (m && MESES[m[1]]) return `${String(MESES[m[1]]).padStart(2, "0")}/${m[3]}`;
  return null;
}

/** Linha de período do LinkedIn: "janeiro de 2020 - o momento (3 anos 2 meses)" */
export function lerPeriodo(t: string): { inicio: string; fim: string; atual: boolean } | null {
  const sem = t.replace(/\(.*?\)\s*$/, "").trim();
  const partes = sem.split(/\s+[-–]\s+/);
  if (partes.length !== 2) return null;
  const inicio = lerData(partes[0]);
  if (!inicio) return null;
  if (ATUAL.test(partes[1].trim())) return { inicio, fim: "", atual: true };
  const fim = lerData(partes[1]);
  return fim ? { inicio, fim, atual: false } : null;
}

const DURACAO = /^(menos de )?\d+\s+(anos?|years?|m[eê]s(es)?|months?)(\s+\d+\s+(m[eê]s(es)?|months?))?$|^less than a year$|^menos de um ano$/i;

/* ---------- seções ---------- */

const SECOES_DIREITA: Record<string, "resumo" | "experiencia" | "formacao" | "outra"> = {
  resumo: "resumo", summary: "resumo", sobre: "resumo", about: "resumo",
  "experiência": "experiencia", experiencia: "experiencia", experience: "experiencia",
  "formação acadêmica": "formacao", "formacao academica": "formacao", education: "formacao", "formação": "formacao",
  "licenças e certificados": "outra", "licenses & certifications": "outra", "trabalho voluntário": "outra", volunteer: "outra",
  "volunteer experience": "outra", projetos: "outra", projects: "outra", publications: "outra", "publicações": "outra",
};
const SECOES_ESQUERDA: Record<string, "contato" | "competencias" | "idiomas" | "certificacoes" | "outra"> = {
  contato: "contato", contact: "contato",
  "principais competências": "competencias", "principais competencias": "competencias", "top skills": "competencias",
  competências: "competencias", skills: "competencias",
  idiomas: "idiomas", languages: "idiomas",
  "certificações": "certificacoes", certificacoes: "certificacoes", certifications: "certificacoes",
  "honors-awards": "outra", "prêmios": "outra", "premios": "outra", publications: "outra", "publicações": "outra", patents: "outra",
};

const NIVEL_IDIOMA: [RegExp, DadosCurriculo["idiomas"][number]["nivel"]][] = [
  [/native|bilingual|nativo|bilíngue|bilingue/i, "nativo"],
  [/full professional|fluente|completa/i, "fluente"],
  [/professional working|profissional|avançad/i, "avancado"],
  [/limited working|limitada|intermedi/i, "intermediario"],
  [/elementary|elementar|básic|basic/i, "basico"],
];

function juntarParagrafos(ls: string[]) {
  const out: string[] = [];
  for (const l of ls) {
    const novo = /^[•\-–*·]/.test(l) || out.length === 0 || /[.!?:;]$/.test(out[out.length - 1]);
    if (novo) out.push(l.replace(/^[•\-–*·]\s*/, ""));
    else out[out.length - 1] += " " + l;
  }
  return out;
}

function mediana(ns: number[]) {
  if (!ns.length) return 0;
  const s = [...ns].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function parecerLocal(t: string) {
  return t.length < 70 && !/[.!?]$/.test(t) && (/,/.test(t) || /brasil|brazil|remoto|remote|híbrido|hybrid|presencial/i.test(t));
}

/** Cidade a partir de "São Paulo, São Paulo, Brasil" -> "São Paulo/SP" quando der; senão o primeiro pedaço */
const UFS: Record<string, string> = {
  acre: "AC", alagoas: "AL", amapá: "AP", amazonas: "AM", bahia: "BA", ceará: "CE", "distrito federal": "DF", "espírito santo": "ES",
  goiás: "GO", maranhão: "MA", "mato grosso": "MT", "mato grosso do sul": "MS", "minas gerais": "MG", pará: "PA", paraíba: "PB",
  paraná: "PR", pernambuco: "PE", piauí: "PI", "rio de janeiro": "RJ", "rio grande do norte": "RN", "rio grande do sul": "RS",
  rondônia: "RO", roraima: "RR", "santa catarina": "SC", "são paulo": "SP", sergipe: "SE", tocantins: "TO",
};
export function lerCidade(t: string) {
  const p = t.split(",").map((s) => s.trim()).filter(Boolean);
  if (!p.length) return "";
  const uf = p[1] ? UFS[p[1].toLowerCase().replace(/^state of /, "")] : undefined;
  return uf ? `${p[0]}/${uf}` : p[0];
}

/* ---------- montagem ---------- */

export function interpretar(esquerda: Linha[], direita: Linha[]): DadosCurriculo {
  const d = curriculoVazio();

  // Coluna da esquerda
  let secE: string | null = null;
  const contato: string[] = [];
  for (const l of esquerda) {
    const k = SECOES_ESQUERDA[l.texto.toLowerCase()];
    if (k) {
      secE = k;
      continue;
    }
    if (secE === "contato") contato.push(l.texto);
    else if (secE === "competencias") d.competencias.push(l.texto.slice(0, 50));
    else if (secE === "idiomas") {
      const m = l.texto.match(/^(.+?)\s*\((.+)\)\s*$/);
      const nivel = m ? NIVEL_IDIOMA.find(([r]) => r.test(m[2]))?.[1] : undefined;
      d.idiomas.push({ idioma: (m ? m[1] : l.texto).slice(0, 40), nivel: nivel ?? "intermediario" });
    } else if (secE === "certificacoes") d.cursos.push({ nome: l.texto.slice(0, 100), instituicao: "", ano: "", horas: "" });
  }
  const textoContato = contato.join(" ");
  d.email = textoContato.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0]?.toLowerCase() ?? "";
  const li = contato.join("").replace(/\s+/g, "").match(/linkedin\.com\/in\/[A-Za-z0-9\-_%]+/i);
  d.linkedin = li ? li[0].replace(/^www\./, "") : "";
  const tel = textoContato.match(/(\+?\(?\d[\d\s()-]{8,20}\d)/);
  d.telefone = tel ? tel[1].trim() : "";

  // Coluna da direita
  if (!direita.length) return limpar(d);
  const maior = Math.max(...direita.map((l) => l.tam));
  const iNome = direita.findIndex((l) => l.tam === maior);
  d.nome = direita[iNome]?.texto.slice(0, 80) ?? "";

  const iSecoes = direita.map((l, i) => (SECOES_DIREITA[l.texto.toLowerCase()] ? i : -1)).filter((i) => i >= 0);
  const fimTopo = iSecoes[0] ?? direita.length;
  const topo = direita.slice(iNome + 1, fimTopo).map((l) => l.texto);
  if (topo.length) {
    const ultimo = topo[topo.length - 1];
    if (topo.length > 1 && parecerLocal(ultimo)) {
      d.cidade = lerCidade(ultimo);
      topo.pop();
    }
    d.cargo = topo.join(" ").split(/\s+[|•·]\s+/)[0].slice(0, 80);
  }

  for (let s = 0; s < iSecoes.length; s++) {
    const tipo = SECOES_DIREITA[direita[iSecoes[s]].texto.toLowerCase()];
    const bloco = direita.slice(iSecoes[s] + 1, iSecoes[s + 1] ?? direita.length);
    if (tipo === "resumo") d.resumo = juntarParagrafos(bloco.map((l) => l.texto)).join(" ").slice(0, 900);
    else if (tipo === "experiencia") d.experiencias = experiencias(bloco);
    else if (tipo === "formacao") d.formacoes = formacoes(bloco);
  }
  return limpar(d);
}

function experiencias(bloco: Linha[]): Experiencia[] {
  const ancoras = bloco.map((l, i) => (lerPeriodo(l.texto) ? i : -1)).filter((i) => i > 0);
  if (!ancoras.length) return [];
  const tamDesc = mediana(bloco.filter((_, i) => !ancoras.includes(i)).map((l) => l.tam));

  type Cab = { inicio: number; empresa: string | null; cargo: string };
  const cabs: Cab[] = ancoras.map((a) => {
    const cargo = bloco[a - 1].texto;
    const antes = bloco[a - 2];
    if (antes && DURACAO.test(antes.texto) && bloco[a - 3]) return { inicio: a - 3, empresa: bloco[a - 3].texto, cargo };
    if (antes && antes.tam >= bloco[a - 1].tam - 0.3 && antes.tam > tamDesc + 0.3 && !lerPeriodo(antes.texto)) {
      return { inicio: a - 2, empresa: antes.texto, cargo };
    }
    return { inicio: a - 1, empresa: null, cargo };
  });

  let empresaAtual = "";
  return ancoras.slice(0, 12).map((a, k) => {
    const p = lerPeriodo(bloco[a].texto)!;
    empresaAtual = cabs[k].empresa ?? empresaAtual;
    let j = a + 1;
    let cidade = "";
    if (bloco[j] && j < (cabs[k + 1]?.inicio ?? bloco.length) && parecerLocal(bloco[j].texto)) {
      cidade = lerCidade(bloco[j].texto);
      j++;
    }
    const fim = cabs[k + 1]?.inicio ?? bloco.length;
    const descricao = juntarParagrafos(bloco.slice(j, fim).map((l) => l.texto)).join("\n");
    return {
      cargo: cabs[k].cargo.slice(0, 80),
      empresa: empresaAtual.slice(0, 80),
      cidade: cidade.slice(0, 60),
      inicio: p.inicio,
      fim: p.fim,
      atual: p.atual,
      descricao: descricao.slice(0, 1200),
    };
  });
}

function formacoes(bloco: Linha[]): Formacao[] {
  const out: Formacao[] = [];
  for (let i = 0; i < bloco.length && out.length < 8; i++) {
    const l = bloco[i].texto;
    const anos = l.match(/\((?:[a-zçã]+\.?\s+(?:de\s+)?)?(\d{4})\s*[-–]\s*(?:[a-zçã]+\.?\s+(?:de\s+)?)?(\d{4})\)\s*$/i);
    const prox = bloco[i + 1]?.texto ?? "";
    const anosProx = !anos && prox.match(/^\(?(\d{4})\s*[-–]\s*(\d{4})\)?$/);
    if (!anos && !l.includes("·") && !anosProx) continue;
    const curso = l.replace(/\s*·?\s*\(.*\)\s*$/, "").replace(/\s*·\s*$/, "").trim();
    const instituicao = i > 0 ? bloco[i - 1].texto : "";
    const a = anos ?? anosProx;
    const fim = a ? a[2] : "";
    out.push({
      curso: curso.slice(0, 100),
      instituicao: instituicao.slice(0, 100),
      inicio: a ? a[1] : "",
      fim,
      situacao: fim && Number(fim) > new Date().getFullYear() ? "cursando" : "concluido",
    });
    if (anosProx) i++;
  }
  return out;
}

function limpar(d: DadosCurriculo): DadosCurriculo {
  d.competencias = [...new Set(d.competencias)].slice(0, 30);
  // passa de novo pelo esquema: corta tamanhos e descarta o que não for válido
  const r = DadosCurriculo.safeParse(d);
  if (r.success) return r.data;
  const campos = r.error.issues.map((i) => String(i.path[0]));
  const copia: Record<string, unknown> = { ...d };
  for (const c of campos) delete copia[c];
  return DadosCurriculo.parse(copia);
}

/**
 * Junta o que veio do LinkedIn com o que a pessoa já digitou:
 * campos de texto só são preenchidos se estiverem vazios; listas recebem os itens novos (sem repetir).
 */
export function mesclar(atual: DadosCurriculo, novo: DadosCurriculo): DadosCurriculo {
  const r: DadosCurriculo = { ...atual };
  for (const k of ["nome", "cargo", "cidade", "telefone", "email", "linkedin", "resumo"] as const) {
    if (!r[k] && novo[k]) r[k] = novo[k];
  }
  const semRepetir = <T>(a: T[], b: T[], chave: (x: T) => string) => {
    const vistos = new Set(a.map(chave));
    return [...a, ...b.filter((x) => !vistos.has(chave(x)))];
  };
  const norm = (s: string) => s.toLowerCase().trim();
  r.experiencias = semRepetir(atual.experiencias, novo.experiencias, (e) => norm(e.cargo + "|" + e.empresa)).slice(0, 12);
  r.formacoes = semRepetir(atual.formacoes, novo.formacoes, (f) => norm(f.curso + "|" + f.instituicao)).slice(0, 8);
  r.cursos = semRepetir(atual.cursos, novo.cursos, (c) => norm(c.nome)).slice(0, 15);
  r.competencias = semRepetir(atual.competencias, novo.competencias, norm).slice(0, 30);
  r.idiomas = semRepetir(atual.idiomas, novo.idiomas, (i) => norm(i.idioma)).slice(0, 8);
  return r;
}

export async function importarLinkedin(bytes: Uint8Array): Promise<{ ok: true; dados: DadosCurriculo } | { ok: false; erro: string }> {
  if (bytes.length > 3 * 1024 * 1024) return { ok: false, erro: "Arquivo grande demais (máximo 3 MB)." };
  if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") return { ok: false, erro: "Isso não parece um PDF." };
  try {
    const { esquerda, direita } = await linhasDoPdf(bytes);
    const d = interpretar(esquerda, direita);
    if (!d.nome && !d.experiencias.length && !d.formacoes.length) {
      return { ok: false, erro: "Não consegui ler esse PDF. Use o PDF gerado pelo LinkedIn (Perfil > Mais > Salvar como PDF)." };
    }
    return { ok: true, dados: d };
  } catch (err) {
    console.error("[linkedin] falha ao ler o PDF", err);
    return { ok: false, erro: "Não consegui ler esse PDF. Tente de novo ou preencha à mão." };
  }
}
