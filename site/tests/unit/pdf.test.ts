import { describe, expect, it } from "vitest";
import { extractText, getDocumentProxy } from "unpdf";
import { AREAS } from "@/lib/curriculo/areas";
import { montarDocumento } from "@/lib/curriculo/documento";
import { MODELOS } from "@/lib/curriculo/modelos";
import { lerDados } from "@/lib/curriculo/tipos";
import { gerarPdf } from "@/lib/pdf/gerar";
import { EXEMPLO } from "../fixtures/exemplo";

const info = { titulo: "Currículo", autor: "Teste", produtor: "Teste" };

async function texto(bytes: Uint8Array) {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return { pdf, text: text as string };
}

describe("PDF compatível com ATS", () => {
  it("gera todos os modelos em todas as áreas, com texto selecionável e acentos", async () => {
    for (const a of AREAS) {
      for (const m of MODELOS) {
        const bytes = await gerarPdf(montarDocumento(EXEMPLO, a.id, m.id), info);
        const { text, pdf } = await texto(bytes);
        expect(pdf.numPages).toBe(1);
        expect(text).toContain("Joana Ribeiro da Conceição");
        expect(text).toContain("Emissão de notas fiscais");
        expect(text).toContain("Escola Estadual Júlio de Castilhos");
      }
    }
  });

  it("não tem imagens: só texto e linhas", async () => {
    const bytes = await gerarPdf(montarDocumento(EXEMPLO, "ti", "moderno"), info);
    const bruto = Buffer.from(bytes).toString("latin1");
    expect(bruto).not.toMatch(/\/Subtype\s*\/Image/);
  });

  it("uma coluna: todo texto começa na margem esquerda ou termina na margem direita (período)", async () => {
    const bytes = await gerarPdf(montarDocumento(EXEMPLO, "administrativo", "moderno"), info);
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const itens = (await (await pdf.getPage(1)).getTextContent()).items as { str: string; width: number; transform: number[] }[];
    // cada texto começa na margem/recuo do marcador ou termina colado na margem direita (período); nada solto no meio
    for (const i of itens.filter((i) => i.str.trim())) {
      const x = i.transform[4];
      const fim = x + i.width;
      expect(x < 70 || Math.abs(fim - (595.28 - 50)) < 1).toBe(true);
    }
  });

  it("remove emoji sem quebrar e mantém travessão", async () => {
    const d = lerDados({ ...EXEMPLO, resumo: "Muito bom 🚀 em vendas – sério ✅" });
    const { text } = await texto(await gerarPdf(montarDocumento(d, "vendas", "classico"), info));
    expect(text).toContain("Muito bom em vendas – sério");
  });

  it("currículo longo vira mais de uma página, sem perder conteúdo", async () => {
    const exps = Array.from({ length: 12 }, (_, i) => ({
      cargo: `Cargo ${i + 1}`,
      empresa: "Empresa",
      inicio: "01/2010",
      fim: "12/2011",
      descricao: Array.from({ length: 6 }, (_, j) => `Realização número ${j + 1} do cargo ${i + 1} com bastante texto para quebrar a linha da página`).join("\n"),
    }));
    const d = lerDados({ ...EXEMPLO, experiencias: exps });
    const { text, pdf } = await texto(await gerarPdf(montarDocumento(d, "administrativo", "classico"), info));
    expect(pdf.numPages).toBeGreaterThan(1);
    expect(text).toContain("Cargo 12");
    expect(text).toContain("Realização número 6 do cargo 12");
  });

  it("link enorme sem espaço é quebrado em vez de sair da página", async () => {
    const d = lerDados({ ...EXEMPLO, linkedin: "linkedin.com/in/" + "a".repeat(100) });
    const bytes = await gerarPdf(montarDocumento(d, "ti", "classico"), info);
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const itens = (await (await pdf.getPage(1)).getTextContent()).items as { str: string; width: number; transform: number[] }[];
    for (const i of itens) expect(i.transform[4] + i.width).toBeLessThanOrEqual(595.28 - 40);
  });
});
