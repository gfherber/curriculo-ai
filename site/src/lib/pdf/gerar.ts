import { PDFDocument, PDFFont, PDFPage, rgb, StandardFonts, type RGB } from "pdf-lib";
import type { Documento, Entrada } from "../curriculo/documento";

/**
 * Gera o PDF do currículo (A4, uma coluna, texto selecionável, fontes padrão do PDF).
 * Sem imagens, tabelas ou ícones: é o formato que os sistemas de recrutamento (ATS) leem melhor.
 */

const A4: [number, number] = [595.28, 841.89];
const PRETO = rgb(0.07, 0.07, 0.07);
const CINZA = rgb(0.3, 0.3, 0.3);

function corHex(hex: string): RGB {
  const n = parseInt(hex.replace("#", ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

type Fontes = { normal: PDFFont; negrito: PDFFont; italico: PDFFont };

/** Troca caracteres que as fontes padrão do PDF não têm (emoji etc.) para não quebrar a geração. */
export function limparTexto(t: string, suportados: Set<number>) {
  let s = "";
  for (const ch of t.normalize("NFC").replace(/\s+/g, " ")) {
    const cp = ch.codePointAt(0)!;
    if (suportados.has(cp)) {
      s += ch;
      continue;
    }
    const semAcento = ch.normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (semAcento && [...semAcento].every((c) => suportados.has(c.codePointAt(0)!))) s += semAcento;
    else if (/[‐-―]/.test(ch)) s += "-";
    // o resto (emoji, símbolos raros) é descartado
  }
  return s.trim();
}

class Pagina {
  page!: PDFPage;
  y = 0;
  constructor(
    private pdf: PDFDocument,
    readonly margem: number,
  ) {
    this.nova();
  }
  get largura() {
    return A4[0] - this.margem * 2;
  }
  nova() {
    this.page = this.pdf.addPage(A4);
    this.y = A4[1] - this.margem;
  }
  /** Garante espaço; se não houver, vira a página. */
  reservar(altura: number) {
    if (this.y - altura < this.margem) this.nova();
  }
}

function quebrar(texto: string, fonte: PDFFont, tamanho: number, largura: number): string[] {
  const out: string[] = [];
  let linha = "";
  const cabe = (t: string) => fonte.widthOfTextAtSize(t, tamanho) <= largura;
  for (const palavra of texto.split(" ").filter(Boolean)) {
    const tentativa = linha ? `${linha} ${palavra}` : palavra;
    if (cabe(tentativa)) {
      linha = tentativa;
      continue;
    }
    if (linha) out.push(linha);
    // palavra maior que a linha inteira (ex.: link longo): quebra no meio
    let resto = palavra;
    while (!cabe(resto)) {
      let i = resto.length - 1;
      while (i > 1 && !cabe(resto.slice(0, i))) i--;
      out.push(resto.slice(0, i));
      resto = resto.slice(i);
    }
    linha = resto;
  }
  if (linha) out.push(linha);
  return out;
}

export async function gerarPdf(doc: Documento, info: { titulo: string; autor: string; produtor: string }): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const m = doc.modelo;
  const serif = m.fonte === "serif";
  const f: Fontes = {
    normal: await pdf.embedFont(serif ? StandardFonts.TimesRoman : StandardFonts.Helvetica),
    negrito: await pdf.embedFont(serif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold),
    italico: await pdf.embedFont(serif ? StandardFonts.TimesRomanItalic : StandardFonts.HelveticaOblique),
  };
  const suportados = new Set(f.normal.getCharacterSet());
  const T = (t: string) => limparTexto(t, suportados);

  pdf.setTitle(T(info.titulo));
  pdf.setAuthor(T(info.autor));
  pdf.setProducer(info.produtor);
  pdf.setCreator(info.produtor);
  pdf.setLanguage("pt-BR");

  const corpo = m.corpo;
  const entre = corpo * 1.38; // altura da linha
  const r = m.respiro;
  const destaque = corHex(doc.cor);
  const p = new Pagina(pdf, m.id === "compacto" ? 40 : 50);

  function escrever(texto: string, o: { fonte: PDFFont; tamanho: number; cor?: RGB; x?: number; largura?: number; centro?: boolean }) {
    const x0 = p.margem + (o.x ?? 0);
    const larg = o.largura ?? p.largura - (o.x ?? 0);
    const alt = o.tamanho * 1.38;
    for (const l of quebrar(T(texto), o.fonte, o.tamanho, larg)) {
      p.reservar(alt);
      p.y -= o.tamanho;
      const w = o.fonte.widthOfTextAtSize(l, o.tamanho);
      p.page.drawText(l, { x: o.centro ? x0 + (larg - w) / 2 : x0, y: p.y, size: o.tamanho, font: o.fonte, color: o.cor ?? PRETO });
      p.y -= alt - o.tamanho;
    }
  }

  // Cabeçalho
  const centro = m.cabecalho === "centro";
  escrever(doc.nome, { fonte: f.negrito, tamanho: m.nome_pt, centro, cor: m.colorido ? destaque : PRETO });
  if (doc.cargo) {
    p.y -= 1;
    escrever(doc.cargo, { fonte: f.normal, tamanho: corpo + 2, centro, cor: CINZA });
  }
  if (doc.contatos.length) {
    p.y -= 2;
    escrever(doc.contatos.join("  |  "), { fonte: f.normal, tamanho: corpo - 0.5, centro, cor: CINZA });
  }
  p.y -= 6 * r;

  function tituloSecao(titulo: string) {
    p.reservar(corpo * 5); // nunca deixa um título sozinho no pé da página
    p.y -= 8 * r;
    const cor = m.colorido ? destaque : PRETO;
    if (m.titulo === "cor") {
      escrever(titulo, { fonte: f.negrito, tamanho: corpo + 2.5, cor });
      p.y -= 3 * r;
      return;
    }
    const t = titulo.toLocaleUpperCase("pt-BR");
    escrever(t, { fonte: f.negrito, tamanho: corpo + 1, cor, centro: m.titulo === "versalete" });
    p.y += 1;
    p.page.drawLine({
      start: { x: p.margem, y: p.y },
      end: { x: p.margem + p.largura, y: p.y },
      thickness: 0.7,
      color: cor,
    });
    p.y -= 5 * r;
  }

  function entrada(e: Entrada) {
    p.reservar(entre * (e.subtitulo ? 3 : 2));
    p.y -= 2 * r;
    const per = T(e.periodo);
    const wPer = per ? f.normal.widthOfTextAtSize(per, corpo) : 0;
    const tit = quebrar(T(e.titulo), f.negrito, corpo + 0.5, p.largura - wPer - 12);
    tit.forEach((l, i) => {
      p.reservar(entre);
      p.y -= corpo + 0.5;
      p.page.drawText(l, { x: p.margem, y: p.y, size: corpo + 0.5, font: f.negrito, color: PRETO });
      if (i === 0 && per) p.page.drawText(per, { x: p.margem + p.largura - wPer, y: p.y, size: corpo, font: f.normal, color: CINZA });
      p.y -= entre - corpo - 0.5;
    });
    if (e.subtitulo) escrever(e.subtitulo, { fonte: f.italico, tamanho: corpo, cor: CINZA });
    for (const l of e.linhas) marcador(l);
    p.y -= 3 * r;
  }

  function marcador(texto: string) {
    const recuo = corpo * 1.3;
    const ls = quebrar(T(texto), f.normal, corpo, p.largura - recuo);
    ls.forEach((l, i) => {
      p.reservar(entre);
      p.y -= corpo;
      if (i === 0) p.page.drawText("•", { x: p.margem + corpo * 0.25, y: p.y, size: corpo, font: f.normal, color: PRETO });
      p.page.drawText(l, { x: p.margem + recuo, y: p.y, size: corpo, font: f.normal, color: PRETO });
      p.y -= entre - corpo;
    });
  }

  for (const s of doc.secoes) {
    tituloSecao(s.titulo);
    for (const it of s.itens) {
      if (it.tipo === "paragrafo") escrever(it.texto, { fonte: f.normal, tamanho: corpo });
      else if (it.tipo === "lista") it.itens.forEach(marcador);
      else entrada(it.entrada);
    }
  }

  return pdf.save();
}
