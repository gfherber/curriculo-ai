/**
 * Modelos visuais. Todos seguem as regras de ATS (sistemas que leem currículos):
 * uma coluna, sem tabelas, sem ícones, sem imagens, fontes padrão e texto selecionável.
 * A diferença entre eles é só tipografia, alinhamento, espaçamento e cor dos títulos.
 */

export type Modelo = {
  id: "classico" | "moderno" | "tradicional" | "compacto";
  nome: string;
  descricao: string;
  /** sans = Helvetica/Arial | serif = Times */
  fonte: "sans" | "serif";
  /** tamanho do texto em pontos */
  corpo: number;
  nome_pt: number;
  cabecalho: "centro" | "esquerda";
  /** estilo do título de seção */
  titulo: "linha" | "cor" | "versalete";
  /** multiplicador de espaço entre blocos */
  respiro: number;
  /** usa a cor da área nos títulos */
  colorido: boolean;
};

export const MODELOS: Modelo[] = [
  {
    id: "classico",
    nome: "Clássico",
    descricao: "Limpo e centralizado. Funciona pra qualquer vaga.",
    fonte: "sans",
    corpo: 10.5,
    nome_pt: 20,
    cabecalho: "centro",
    titulo: "linha",
    respiro: 1,
    colorido: false,
  },
  {
    id: "moderno",
    nome: "Moderno",
    descricao: "Nome grande à esquerda e títulos na cor da área.",
    fonte: "sans",
    corpo: 10.5,
    nome_pt: 24,
    cabecalho: "esquerda",
    titulo: "cor",
    respiro: 1.1,
    colorido: true,
  },
  {
    id: "tradicional",
    nome: "Tradicional",
    descricao: "Fonte serifada, sóbrio. Bom pra saúde, jurídico e concursos.",
    fonte: "serif",
    corpo: 11,
    nome_pt: 20,
    cabecalho: "centro",
    titulo: "versalete",
    respiro: 1,
    colorido: false,
  },
  {
    id: "compacto",
    nome: "Compacto",
    descricao: "Letra menor e menos espaço: cabe mais experiência em 1 página.",
    fonte: "sans",
    corpo: 9.5,
    nome_pt: 17,
    cabecalho: "esquerda",
    titulo: "linha",
    respiro: 0.75,
    colorido: true,
  },
];

export function modelo(id: string): Modelo | undefined {
  return MODELOS.find((m) => m.id === id);
}

export function modeloOuPadrao(id: string): Modelo {
  return modelo(id) ?? MODELOS[0];
}
