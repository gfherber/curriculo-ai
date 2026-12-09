import { PDFDocument, StandardFonts } from "pdf-lib";

/**
 * PDF parecido com o que o LinkedIn gera (2 colunas, mesmos tamanhos de letra).
 * Serve para testar o importador. O real pode variar: por isso a pessoa sempre revisa.
 */
export async function pdfLinkedinFalso(idioma: "pt" | "en" = "pt") {
  const pt = idioma === "pt";
  const pdf = await PDFDocument.create();
  const f = await pdf.embedFont(StandardFonts.Helvetica);
  const b = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([612, 792]);
  let yE = 750, yD = 750;
  const esq = (t: string, tam = 10.5, fonte = f) => { page.drawText(t, { x: 30, y: yE, size: tam, font: fonte }); yE -= tam * 1.5; };
  const dir = (t: string, tam = 10.5, fonte = f) => {
    if (yD < 60) { page.drawText(pt ? "Página 1 de 2" : "Page 1 of 2", { x: 280, y: 25, size: 9, font: f }); page = pdf.addPage([612, 792]); yD = 750; }
    page.drawText(t, { x: 230, y: yD, size: tam, font: fonte }); yD -= tam * 1.5;
  };
  esq(pt ? "Contato" : "Contact", 13, b);
  esq("(51) 98888-7777 (Mobile)");
  esq("carlos.teste@email.com");
  esq("www.linkedin.com/in/carlos-");
  esq("souza-teste (LinkedIn)");
  yE -= 10;
  esq(pt ? "Principais competências" : "Top Skills", 13, b);
  esq("Atendimento ao cliente"); esq("Negociação"); esq("CRM");
  yE -= 10;
  esq(pt ? "Idiomas" : "Languages", 13, b);
  esq(pt ? "Inglês (Limited Working)" : "English (Professional Working)");
  esq(pt ? "Espanhol (Elementary)" : "Spanish (Native or Bilingual)");
  yE -= 10;
  esq(pt ? "Certificações" : "Certifications", 13, b);
  esq("Técnicas de Vendas Consultivas");

  dir("Carlos Souza Teste", 26, b);
  dir("Consultor de Vendas | Varejo e Atendimento", 12);
  dir(pt ? "Porto Alegre, Rio Grande do Sul, Brasil" : "Porto Alegre, Rio Grande do Sul, Brazil", 10.5);
  yD -= 8;
  dir(pt ? "Resumo" : "Summary", 15.75, b);
  dir("Consultor de vendas com 6 anos de experiência no varejo de eletrônicos,");
  dir("com foco em atendimento consultivo e metas mensais.");
  yD -= 8;
  dir(pt ? "Experiência" : "Experience", 15.75, b);
  dir("Loja Exemplo S.A.", 12, b);
  dir(pt ? "4 anos 2 meses" : "4 years 2 months");
  dir("Consultor de Vendas Sênior", 11.5, b);
  dir(pt ? "março de 2023 - o momento (1 ano 10 meses)" : "March 2023 - Present (1 year 10 months)");
  dir(pt ? "Porto Alegre, Rio Grande do Sul, Brasil" : "Porto Alegre, Rio Grande do Sul, Brazil");
  dir("Atingi 115% da meta anual em 2024.");
  dir("Treinei 5 novos vendedores da equipe.");
  dir("Consultor de Vendas", 11.5, b);
  dir(pt ? "novembro de 2020 - fevereiro de 2023 (2 anos 4 meses)" : "November 2020 - February 2023 (2 years 4 months)");
  dir("Atendimento consultivo e pós-venda de eletrônicos e");
  dir("eletrodomésticos.");
  dir("Mercado Bom Preço", 12, b);
  dir(pt ? "Operador de Caixa" : "Cashier", 11.5, b);
  dir(pt ? "janeiro de 2018 - outubro de 2020 (2 anos 10 meses)" : "January 2018 - October 2020 (2 years 10 months)");
  dir("Canoas, Rio Grande do Sul, Brasil");
  dir("Operação de caixa e fechamento diário.");
  yD -= 8;
  for (let i = 0; i < 18; i++) dir(" ");
  dir(pt ? "Formação acadêmica" : "Education", 15.75, b);
  dir("Universidade Exemplo", 12, b);
  dir(pt ? "Tecnólogo, Gestão Comercial · (2019 - 2021)" : "Associate's degree, Sales Management · (2019 - 2021)");
  dir("Escola Estadual Central", 12, b);
  dir(pt ? "Ensino Médio · (2014 - 2016)" : "High School · (2014 - 2016)");
  page.drawText(pt ? "Página 2 de 2" : "Page 2 of 2", { x: 280, y: 25, size: 9, font: f });
  return pdf.save();
}
