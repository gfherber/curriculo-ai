import { describe, expect, it } from "vitest";
import { importarLinkedin, lerCidade, lerData, lerPeriodo, mesclar } from "@/lib/linkedin/importar";
import { curriculoVazio, lerDados } from "@/lib/curriculo/tipos";
import { pdfLinkedinFalso } from "../fixtures/linkedin-falso";

describe("datas do LinkedIn", () => {
  it("lê português e inglês", () => {
    expect(lerData("janeiro de 2020")).toBe("01/2020");
    expect(lerData("March 2023")).toBe("03/2023");
    expect(lerData("set 2019")).toBe("09/2019");
    expect(lerData("2018")).toBe("2018");
    expect(lerData("ontem")).toBeNull();
  });
  it("lê período com 'o momento' e duração", () => {
    expect(lerPeriodo("março de 2023 - o momento (1 ano 10 meses)")).toEqual({ inicio: "03/2023", fim: "", atual: true });
    expect(lerPeriodo("January 2018 - October 2020 (2 years 10 months)")).toEqual({ inicio: "01/2018", fim: "10/2020", atual: false });
    expect(lerPeriodo("Consultor de vendas - loja")).toBeNull();
  });
  it("cidade com UF", () => {
    expect(lerCidade("Porto Alegre, Rio Grande do Sul, Brasil")).toBe("Porto Alegre/RS");
    expect(lerCidade("São Paulo, São Paulo, Brazil")).toBe("São Paulo/SP");
    expect(lerCidade("Lisboa, Portugal")).toBe("Lisboa");
  });
});

describe("importação do PDF do LinkedIn", () => {
  for (const idioma of ["pt", "en"] as const) {
    it(`lê o perfil (${idioma})`, async () => {
      const r = await importarLinkedin(await pdfLinkedinFalso(idioma));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      const d = r.dados;
      expect(d.nome).toBe("Carlos Souza Teste");
      expect(d.cargo).toBe("Consultor de Vendas");
      expect(d.cidade).toBe("Porto Alegre/RS");
      expect(d.email).toBe("carlos.teste@email.com");
      expect(d.telefone).toBe("(51) 98888-7777");
      expect(d.linkedin).toBe("linkedin.com/in/carlos-souza-teste");
      expect(d.resumo).toMatch(/^Consultor de vendas com 6 anos.*metas mensais\.$/);
      expect(d.experiencias).toHaveLength(3);
      expect(d.experiencias[0]).toMatchObject({ cargo: "Consultor de Vendas Sênior", empresa: "Loja Exemplo S.A.", inicio: "03/2023", atual: true, cidade: "Porto Alegre/RS" });
      expect(d.experiencias[0].descricao).toBe("Atingi 115% da meta anual em 2024.\nTreinei 5 novos vendedores da equipe.");
      // segundo cargo na mesma empresa
      expect(d.experiencias[1]).toMatchObject({ empresa: "Loja Exemplo S.A.", inicio: "11/2020", fim: "02/2023" });
      expect(d.experiencias[1].descricao).toBe("Atendimento consultivo e pós-venda de eletrônicos e eletrodomésticos.");
      expect(d.experiencias[2]).toMatchObject({ empresa: "Mercado Bom Preço", inicio: "01/2018", fim: "10/2020", cidade: "Canoas/RS" });
      expect(d.formacoes).toHaveLength(2);
      expect(d.formacoes[0]).toMatchObject({ instituicao: "Universidade Exemplo", inicio: "2019", fim: "2021" });
      expect(d.competencias).toEqual(["Atendimento ao cliente", "Negociação", "CRM"]);
      expect(d.idiomas).toHaveLength(2);
      expect(d.cursos[0].nome).toBe("Técnicas de Vendas Consultivas");
    });
  }

  it("recusa o que não é PDF", async () => {
    const r = await importarLinkedin(new TextEncoder().encode("olá, não sou um PDF"));
    expect(r).toEqual({ ok: false, erro: "Isso não parece um PDF." });
  });

  it("recusa arquivo grande demais", async () => {
    const r = await importarLinkedin(new Uint8Array(4 * 1024 * 1024));
    expect(r.ok).toBe(false);
  });

  it("mesclar não apaga o que a pessoa já digitou e não repete itens", () => {
    const atual = lerDados({ nome: "Meu Nome", experiencias: [{ cargo: "Vendedor", empresa: "Loja" }] });
    const novo = lerDados({ nome: "Outro", cargo: "Consultor", experiencias: [{ cargo: "vendedor", empresa: "loja" }, { cargo: "Caixa", empresa: "Mercado" }] });
    const r = mesclar(atual, novo);
    expect(r.nome).toBe("Meu Nome");
    expect(r.cargo).toBe("Consultor");
    expect(r.experiencias.map((e) => e.cargo)).toEqual(["Vendedor", "Caixa"]);
    expect(mesclar(curriculoVazio(), novo).nome).toBe("Outro");
  });
});
