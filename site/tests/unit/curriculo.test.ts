import { describe, expect, it } from "vitest";
import { AREAS } from "@/lib/curriculo/areas";
import { linhas, montarDocumento } from "@/lib/curriculo/documento";
import { MODELOS } from "@/lib/curriculo/modelos";
import { curriculoVazio, lerDados, progresso } from "@/lib/curriculo/tipos";
import { EXEMPLO } from "../fixtures/exemplo";

describe("dados do currículo", () => {
  it("é tolerante: campo pela metade vira vazio e nunca derruba o salvamento", () => {
    const d = lerDados({ nome: "  Ana  ", telefone: "12", email: "ANA@X.COM", experiencias: [{ inicio: "03/20", fim: "2024" }, "lixo", 5] });
    expect(d.nome).toBe("Ana");
    expect(d.telefone).toBe("");
    expect(d.email).toBe("ana@x.com");
    expect(d.experiencias[0].inicio).toBe("");
    expect(d.experiencias[0].fim).toBe("2024");
    expect(d.experiencias).toHaveLength(3);
  });
  it("corta tamanhos e quantidades", () => {
    const d = lerDados({ nome: "x".repeat(500), competencias: Array.from({ length: 80 }, (_, i) => `c${i}`), experiencias: Array(40).fill({}) });
    expect(d.nome).toHaveLength(80);
    expect(d.competencias).toHaveLength(30);
    expect(d.experiencias).toHaveLength(12);
  });
  it("lixo vira currículo vazio", () => {
    expect(lerDados(null)).toEqual(curriculoVazio());
    expect(lerDados("texto")).toEqual(curriculoVazio());
  });
  it("não tem campo de CPF, foto, idade ou estado civil", () => {
    for (const k of Object.keys(curriculoVazio())) expect(k).not.toMatch(/^(cpf|rg|foto|nascimento|idade|estadoCivil|endereco|genero|sexo)$/i);
  });
  it("progresso vai de 0 a 100", () => {
    expect(progresso(curriculoVazio())).toBe(0);
    expect(progresso(EXEMPLO)).toBe(100);
  });
});

describe("montagem do documento", () => {
  it("cada área tem sua ordem de seções", () => {
    const ordem = (a: string) => montarDocumento(EXEMPLO, a, "classico").secoes.map((s) => s.id);
    expect(ordem("administrativo")[1]).toBe("experiencias");
    expect(ordem("ti")[1]).toBe("competencias");
    expect(ordem("saude")[1]).toBe("formacoes");
    expect(ordem("primeiro-emprego")[1]).toBe("formacoes");
  });
  it("primeiro emprego chama o resumo de Objetivo", () => {
    expect(montarDocumento(EXEMPLO, "primeiro-emprego", "classico").secoes[0].titulo).toBe("Objetivo");
  });
  it("seções vazias somem", () => {
    const d = { ...EXEMPLO, cursos: [], idiomas: [] };
    const ids = montarDocumento(d, "administrativo", "classico").secoes.map((s) => s.id);
    expect(ids).not.toContain("cursos");
    expect(ids).not.toContain("idiomas");
  });
  it("tira marcadores digitados e linhas vazias", () => {
    expect(linhas("- um\n\n• dois\n* três\n  quatro ")).toEqual(["um", "dois", "três", "quatro"]);
  });
  it("modelo sem cor usa preto; com cor usa a cor da área", () => {
    expect(montarDocumento(EXEMPLO, "ti", "classico").cor).toBe("#111111");
    expect(montarDocumento(EXEMPLO, "ti", "moderno").cor).toBe(AREAS.find((a) => a.id === "ti")!.cor);
  });
  it("toda área recomenda só modelos que existem, os 4", () => {
    for (const a of AREAS) expect([...a.modelos].sort()).toEqual(MODELOS.map((m) => m.id).sort());
  });
  it("área ou modelo desconhecido cai no padrão", () => {
    const d = montarDocumento(EXEMPLO, "xpto", "xpto");
    expect(d.modelo.id).toBe("classico");
  });
});
